import { NextRequest, NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { deriveTemplate } from "@/lib/sms-template";
import { createHash } from "crypto";
import { z } from "zod";

const deriveSchema = z.object({
  mode: z.literal("derive"),
  raw_message: z.string().min(1),
  sender: z.string().default(""),
  amount: z.number().positive(),
  merchant: z.string().min(1),
  account: z.string().min(1),
  type: z.enum(["debit", "credit"]),
});

const manualSchema = z.object({
  mode: z.literal("manual"),
  sender: z.string().default(""),
  pattern: z.string().min(1),
  type: z.enum(["debit", "credit"]),
});

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { data, error } = await dbAdmin
    .from("sms_templates")
    .select("*")
    .is("user_id", null)
    .order("use_count", { ascending: false });

  if (error) return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const modeCheck = z.object({ mode: z.enum(["derive", "manual"]) }).safeParse(body);
  if (!modeCheck.success) {
    return NextResponse.json({ error: "mode must be 'derive' or 'manual'" }, { status: 422 });
  }

  if (modeCheck.data.mode === "derive") {
    const parsed = deriveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 422 },
      );
    }
    const { raw_message, sender, amount, merchant, account, type } = parsed.data;
    const tmpl = deriveTemplate(raw_message, { amount, merchant, account, type });
    if (!tmpl) {
      return NextResponse.json(
        {
          error:
            "Could not derive a pattern from this message — check that all fields appear in the raw text",
        },
        { status: 422 },
      );
    }

    const { data, error } = await dbAdmin
      .from("sms_templates")
      .insert({
        user_id: null,
        sender,
        pattern: tmpl.pattern,
        signature: tmpl.signature,
        default_type: tmpl.default_type,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: "Failed to save template" }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  }

  // manual mode
  const parsed = manualSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const signature = createHash("sha256").update(parsed.data.pattern).digest("hex").slice(0, 32);
  const { data, error } = await dbAdmin
    .from("sms_templates")
    .insert({
      user_id: null,
      sender: parsed.data.sender,
      pattern: parsed.data.pattern,
      signature,
      default_type: parsed.data.type,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: "Failed to save template" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
