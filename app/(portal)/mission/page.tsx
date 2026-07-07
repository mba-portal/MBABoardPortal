import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { MissionClient } from "./mission-client";
import type { Profile } from "@/lib/types";
import type { VisionSection } from "./mission-client";

export default async function MissionPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: me }, { map: flags }, { data: sections }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    getFlags(supabase),
    supabase.from("vision_sections").select("*").order("position"),
  ]);
  const isAdmin = me?.role === "admin";
  if (!flags.mission_values && !isAdmin) redirect("/dashboard");

  return (
    <MissionClient
      sections={(sections as VisionSection[]) ?? []}
      isAdmin={!!isAdmin}
      featureEnabled={!!flags.mission_values}
    />
  );
}
