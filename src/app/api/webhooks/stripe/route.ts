import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient as createServerClient } from "@supabase/supabase-js";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const { tenant_id, month, year } = session.metadata ?? {};

    if (!tenant_id || !month || !year) {
      return NextResponse.json({ error: "Missing metadata" }, { status: 400 });
    }

    // Use service role to bypass RLS for webhook writes
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: tenant } = await supabase
      .from("tenants")
      .select("rent_amount")
      .eq("id", tenant_id)
      .single();

    await supabase.from("payments").upsert({
      tenant_id,
      amount: tenant?.rent_amount ?? (session.amount_total ?? 0) / 100,
      month: Number(month),
      year: Number(year),
      paid_date: new Date().toISOString().split("T")[0],
      stripe_payment_intent_id: session.payment_intent as string,
      status: "paid",
    }, { onConflict: "tenant_id,month,year" });
  }

  return NextResponse.json({ received: true });
}
