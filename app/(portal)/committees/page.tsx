import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { CommitteesClient } from "./committees-client";
import type { Profile, Committee } from "@/lib/types";

export default async function CommitteesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: me }, { map: flags }, { data: committees }, { data: members }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    getFlags(supabase),
    supabase
      .from("committees")
      .select("*, board_rep:profiles!committees_board_rep_id_fkey(*), committee_members(*)")
      .order("type")
      .order("name"),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
  ]);
  const isAdmin = me?.role === "admin";
  if (!flags.committees && !isAdmin) redirect("/dashboard");

  return (
    <CommitteesClient
      committees={(committees as unknown as Committee[]) ?? []}
      boardMembers={(members as Profile[]) ?? []}
      me={me as Profile}
      featureEnabled={!!flags.committees}
    />
  );
}
