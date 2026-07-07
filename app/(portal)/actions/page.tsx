import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { ActionsClient } from "./actions-client";
import type { Profile, Meeting } from "@/lib/types";
import type { ActionItemRow } from "./actions-client";

export default async function ActionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: me }, { map: flags }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    getFlags(supabase),
  ]);
  const isAdmin = me?.role === "admin";
  if (!flags.action_items && !isAdmin) redirect("/dashboard");

  const [{ data: items }, { data: members }, { data: meetings }] = await Promise.all([
    supabase
      .from("action_items")
      .select("*, assignee:profiles!action_items_assignee_id_fkey(*)")
      .order("status")
      .order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
    supabase.from("meetings").select("*").order("starts_at", { ascending: false }).limit(20),
  ]);

  return (
    <ActionsClient
      items={(items as unknown as ActionItemRow[]) ?? []}
      members={(members as Profile[]) ?? []}
      meetings={(meetings as Meeting[]) ?? []}
      me={me as Profile}
      featureEnabled={!!flags.action_items}
    />
  );
}
