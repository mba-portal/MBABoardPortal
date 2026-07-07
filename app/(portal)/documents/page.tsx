import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { DocumentsClient } from "./documents-client";
import type { Profile, Meeting } from "@/lib/types";
import type { DocumentRow } from "./documents-client";

export default async function DocumentsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: me }, { map: flags }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    getFlags(supabase),
  ]);
  const isAdmin = me?.role === "admin";
  if (!flags.documents && !isAdmin) redirect("/dashboard");

  const [{ data: docs }, { data: meetings }] = await Promise.all([
    supabase
      .from("documents")
      .select("*, uploader:profiles!documents_uploaded_by_fkey(*)")
      .order("created_at", { ascending: false }),
    supabase.from("meetings").select("*").order("starts_at", { ascending: false }).limit(20),
  ]);

  return (
    <DocumentsClient
      docs={(docs as unknown as DocumentRow[]) ?? []}
      meetings={(meetings as Meeting[]) ?? []}
      me={me as Profile}
      featureEnabled={!!flags.documents}
    />
  );
}
