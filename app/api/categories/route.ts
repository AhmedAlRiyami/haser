import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1).max(50),
  icon: z.string().min(1).max(4),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

// GET /api/categories — list user's categories (defaults + custom)
export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await dbAdmin
    .from("categories")
    .select("*")
    .or(`user_id.eq.${user.id},is_default.eq.true`)
    .order("is_default", { ascending: false })
    .order("name");

  if (error) return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  return NextResponse.json(data);
}

// POST /api/categories — create a custom category for the user
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  // Check for duplicate name
  const { data: existing } = await dbAdmin
    .from("categories")
    .select("id")
    .eq("name", parsed.data.name)
    .or(`user_id.eq.${user.id},is_default.eq.true`)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "A category with this name already exists" },
      { status: 409 },
    );
  }

  const { data, error } = await dbAdmin
    .from("categories")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      icon: parsed.data.icon,
      color: parsed.data.color,
      is_default: false,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "Failed to create" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
