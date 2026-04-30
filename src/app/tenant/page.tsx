import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import TenantPortal from "@/components/TenantPortal";
import { isSupabaseConfigured } from "@/lib/env";
import { previewTenants } from "@/lib/preview-data";

export default async function TenantPage() {
  if (!isSupabaseConfigured()) {
    return <TenantPortal tenant={previewTenants[0]} />;
  }

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: raw } = await supabase
    .from("tenants")
    .select(`
      id, name, email, rent_amount, due_day,
      properties (address, unit),
      payments (id, amount, month, year, paid_date, status),
      documents (id, name, storage_path, uploaded_at)
    `)
    .eq("user_id", user.id)
    .single();

  if (!raw) redirect("/login");

  const tenant = {
    ...raw,
    properties: Array.isArray(raw.properties) ? (raw.properties[0] ?? null) : raw.properties,
  };

  return <TenantPortal tenant={tenant} />;
}
