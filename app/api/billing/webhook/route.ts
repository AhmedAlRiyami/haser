import { NextRequest, NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

// Stripe sends raw body — Next.js must NOT parse it
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription") break;
      const userId = session.metadata?.haser_user_id;
      if (!userId) break;

      const stripeSub = await getStripe().subscriptions.retrieve(session.subscription as string);
      const periodEnd =
        "current_period_end" in stripeSub
          ? new Date(
              (stripeSub as { current_period_end: number }).current_period_end * 1000,
            ).toISOString()
          : null;
      await dbAdmin.from("subscriptions").upsert(
        {
          user_id: userId,
          plan: "pro",
          status: "active",
          stripe_customer_id: session.customer as string,
          stripe_subscription_id: session.subscription as string,
          current_period_end: periodEnd,
        },
        { onConflict: "user_id" },
      );
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription & { current_period_end: number };
      const isActive = sub.status === "active";
      await dbAdmin
        .from("subscriptions")
        .update({
          plan: isActive ? "pro" : "free",
          status: sub.status,
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
        })
        .eq("stripe_subscription_id", sub.id);
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await dbAdmin
        .from("subscriptions")
        .update({ plan: "free", status: "cancelled", stripe_subscription_id: null })
        .eq("stripe_subscription_id", sub.id);
      break;
    }
  }

  return NextResponse.json({ received: true });
}
