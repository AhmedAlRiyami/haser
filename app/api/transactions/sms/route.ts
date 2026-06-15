import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { dbAdmin } from "@/lib/db";
import { parseSms } from "@/lib/sms-parse";
import { resolveCategoryId } from "@/lib/resolve-category";

/**
 * POST /api/transactions/sms — authenticated via API key (iPhone Shortcut).
 *
 * Accepts a raw bank SMS, parses it server-side with the heuristic parser, and
 * lands it in the review queue (sms_inbox). v1 reviews everything — nothing is
 * written to `transactions` here. Approving an item (see /api/inbox/[id]) is
 * what creates the real transaction.
 *
 * Always responds quickly so the Shortcut never hangs.
 */
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const apiKey = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!apiKey) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  const { data: user, error: userError } = await dbAdmin
    .from("users")
    .select("id")
    .eq("api_key", apiKey)
    .single();
  if (userError || !user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  let body: { message?: unknown; sender?: unknown; receivedAt?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Missing 'message'" }, { status: 422 });
  }
  const sender = typeof body.sender === "string" ? body.sender.trim() : null;
  const receivedAt = typeof body.receivedAt === "string" ? body.receivedAt : null;

  // Dedup: the same raw message from the same sender (Shortcut double-fire, or
  // a manual re-run) is ignored if it's already waiting in the queue.
  const dedupHash = createHash("sha256")
    .update(`${user.id}|${sender ?? ""}|${message.replace(/\s+/g, " ")}`)
    .digest("hex");

  const { data: dupe } = await dbAdmin
    .from("sms_inbox")
    .select("id")
    .eq("user_id", user.id)
    .eq("dedup_hash", dedupHash)
    .eq("status", "pending")
    .maybeSingle();

  if (dupe) {
    return NextResponse.json({ status: "duplicate", id: dupe.id }, { status: 200 });
  }

  const parsed = parseSms(message, receivedAt);
  const categoryId = await resolveCategoryId(user.id, parsed.merchant);

  const { data: item, error: insertError } = await dbAdmin
    .from("sms_inbox")
    .insert({
      user_id: user.id,
      raw_message: message,
      sender,
      received_at: receivedAt ? new Date(receivedAt).toISOString() : null,
      account: parsed.account,
      amount: parsed.amount,
      merchant: parsed.merchant,
      type: parsed.type,
      transaction_date: parsed.transactionDate,
      category_id: categoryId,
      confidence: parsed.confidence,
      missing_fields: parsed.missingFields,
      dedup_hash: dedupHash,
      status: "pending",
    })
    .select("id")
    .single();

  if (insertError) {
    console.error("SMS inbox insert error:", insertError);
    return NextResponse.json({ error: "Failed to queue message" }, { status: 500 });
  }

  return NextResponse.json(
    { status: "queued", id: item.id, missing_fields: parsed.missingFields },
    { status: 201 }
  );
}
