import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { MeetingDetail, type PacketDoc } from "./meeting-detail";
import type { Meeting, Profile } from "@/lib/types";

export default async function MeetingPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: meeting }, { data: me }, { data: members }, { map: flags }] = await Promise.all([
    supabase
      .from("meetings")
      .select(
        `*,
         agenda_items(*, presenter:profiles!agenda_items_presenter_id_fkey(*)),
         attendance(*, member:profiles!attendance_member_id_fkey(*)),
         motions(*, votes(*, member:profiles!votes_member_id_fkey(*)))`
      )
      .eq("id", id)
      .single(),
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
    getFlags(supabase),
  ]);

  if (!meeting) notFound();

  const isAdmin = (me as Profile)?.role === "admin";
  // RLS hides documents when the flag is off; this query is safe either way.
  const { data: packet } = await supabase
    .from("documents")
    .select("id, name, storage_path, folder")
    .eq("meeting_id", id)
    .order("created_at");

  return (
    <MeetingDetail
      meeting={meeting as unknown as Meeting}
      me={me as Profile}
      members={(members as Profile[]) ?? []}
      showMotions={!!flags.motions || isAdmin}
      packet={(packet as PacketDoc[]) ?? []}
    />
  );
}
