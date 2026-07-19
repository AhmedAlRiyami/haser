import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbAdmin } from "@/lib/db";

const bodySchema = z.object({ email: z.email() });

/**
 * Email-first auth: tells the login page whether to show the
 * "enter your password" or "create a password" step.
 */
export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();

  const { data, error } = await dbAdmin
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }

  return NextResponse.json({ exists: !!data });
}
