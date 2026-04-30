import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: doc } = await supabase
    .from("documents")
    .select("storage_path, name")
    .eq("id", id)
    .single();

  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.storage_path, 60);

  if (!data?.signedUrl) return NextResponse.json({ error: "Could not generate URL" }, { status: 500 });

  return NextResponse.redirect(data.signedUrl);
}
