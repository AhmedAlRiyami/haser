import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const stripe = getStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const [{ data: sub }, { data: userData }] = await Promise.all([
    dbAdmin
      .from("subscriptions")
      .select("stripe_customer_id, plan, status")
      .eq("user_id", user.id)
      .maybeSingle(),
    dbAdmin.from("users").select("email, name").eq("id", user.id).single(),
  ]);

  if (sub?.plan === "pro" && sub?.status === "active") {
    return NextResponse.json({ error: "Already on Pro plan" }, { status: 409 });
  }

  let customerId = sub?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: userData?.email ?? user.email ?? undefined,
      name: userData?.name ?? undefined,
      metadata: { haser_user_id: user.id },
    });
    customerId = customer.id;
    await dbAdmin
      .from("subscriptions")
      .upsert(
        { user_id: user.id, stripe_customer_id: customerId, plan: "free", status: "active" },
        { onConflict: "user_id" },
      );
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: process.env.STRIPE_PRO_PRICE_ID!, quantity: 1 }],
    success_url: `${appUrl}/billing?success=1`,
    cancel_url: `${appUrl}/billing`,
    metadata: { haser_user_id: user.id },
    subscription_data: { metadata: { haser_user_id: user.id } },
  });

  return NextResponse.json({ url: session.url });
}
