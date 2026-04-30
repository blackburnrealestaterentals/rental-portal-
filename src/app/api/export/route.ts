import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.user_metadata?.role !== "owner") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const year = new URL(req.url).searchParams.get("year") ?? new Date().getFullYear();

  const { data: tenants } = await supabase
    .from("tenants")
    .select(`
      name, rent_amount,
      properties (address),
      payments (month, year, paid_date, status)
    `)
    .order("name");

  if (!tenants) return NextResponse.json({ error: "No data" }, { status: 500 });

  const header = ["Tenant", "Property", "Rent", ...MONTHS].join(",");
  const rows = tenants.map((t) => {
    const monthCols = MONTHS.map((_, i) => {
      const p = (t.payments as { month: number; year: number; paid_date: string | null; status: string }[])
        .find((p) => p.month === i + 1 && p.year === Number(year));
      return p?.status === "paid" ? (p.paid_date ?? "Paid") : "";
    });
    return [
      `"${t.name}"`,
      `"${(t.properties as unknown as { address: string }[] | null)?.[0]?.address ?? ""}"`,
      t.rent_amount,
      ...monthCols,
    ].join(",");
  });

  const csv = [header, ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="blackburn-rentals-${year}.csv"`,
    },
  });
}
