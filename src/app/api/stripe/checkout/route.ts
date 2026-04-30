import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const { tenantId, month, year, amount } = await req.json();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: tenant } = await supabase
    .from("tenants")
    .select("name, email")
    .eq("id", tenantId)
    .eq("user_id", user.id)
    .single();

  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card", "us_bank_account", "link"],
    mode: "payment",
    customer_email: tenant.email,
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: Math.round(amount * 100),
          product_data: {
            name: `Rent - ${monthNames[month - 1]} ${year}`,
            description: `Monthly rent payment for ${tenant.name}`,
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      tenant_id: tenantId,
      month: String(month),
      year: String(year),
    },
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/tenant?payment=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/tenant`,
  });

  return NextResponse.json({ url: session.url });
}
