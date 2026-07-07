import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { AdminClient } from "./admin-client";
import type { Profile, Rock, Meeting, Bulletin, DirectoryUser } from "@/lib/types";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: me } = await supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>();
  // UI gate only — every query/mutation below is enforced by RLS regardless.
  if (!me || me.role !== "admin") redirect("/dashboard");

  const [{ data: rocks }, { data: meetings }, { data: bulletins }, { data: directory }, { list: flags }] =
    await Promise.all([
      supabase.from("rocks").select("*, owner:profiles!rocks_owner_id_fkey(*)").order("archived").order("created_at"),
      supabase.from("meetings").select("*").order("starts_at", { ascending: false }),
      supabase.from("bulletins").select("*").order("created_at", { ascending: false }),
      supabase.rpc("admin_list_users"),
      getFlags(supabase),
    ]);

  return (
    <AdminClient
      me={me}
      rocks={(rocks as Rock[]) ?? []}
      meetings={(meetings as Meeting[]) ?? []}
      bulletins={(bulletins as Bulletin[]) ?? []}
      directory={(directory as DirectoryUser[]) ?? []}
      flags={flags}
    />
  );
}
