import { createClient } from "@/lib/supabase/server";
import { RocksClient } from "./goals-client";
import type { Profile, Rock } from "@/lib/types";

export default async function GoalsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: rocks }, { data: profile }, { data: members }] = await Promise.all([
    supabase
      .from("rocks")
      .select(
        `*, owner:profiles!rocks_owner_id_fkey(*),
         milestones(*, owner:profiles!milestones_owner_id_fkey(*),
           milestone_notes(*, author:profiles!milestone_notes_author_id_fkey(*)))`
      )
      .eq("archived", false)
      .order("type")
      .order("created_at"),
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
  ]);

  return (
    <RocksClient
      rocks={(rocks as unknown as Rock[]) ?? []}
      members={(members as Profile[]) ?? []}
      me={profile as Profile}
    />
  );
}
