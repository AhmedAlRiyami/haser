import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ locale: z.enum(["en", "ar"]) });

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid locale" }, { status: 422 });

  const response = NextResponse.json({ ok: true });
  response.cookies.set("HASER_LANG", parsed.data.locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}
