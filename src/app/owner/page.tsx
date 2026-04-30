import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import OwnerDashboard from "@/components/OwnerDashboard";
import { isSupabaseConfigured } from "@/lib/env";
import { previewTenants } from "@/lib/preview-data";

export default async function OwnerPage() {
  const currentDate = new Date();
  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();

  if (!isSupabaseConfigured()) {
    return <OwnerDashboard tenants={previewTenants} currentMonth={month} currentYear={year} />;
  }

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.user_metadata?.role !== "owner") {
    redirect("/login");
  }

  const { data: raw } = await supabase
    .from("tenants")
    .select(`
      id, name, email, phone, rent_amount, due_day,
      properties (address, unit),
      payments (id, amount, month, year, paid_date, status)
    `)
    .order("name");

  // Supabase returns joined rows as arrays; normalize to single object
  const tenants = (raw ?? []).map((t) => ({
    ...t,
    properties: Array.isArray(t.properties) ? (t.properties[0] ?? null) : t.properties,
  }));

  return <OwnerDashboard tenants={tenants} currentMonth={month} currentYear={year} />;
}
