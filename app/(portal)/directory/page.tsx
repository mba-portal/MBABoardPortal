import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { DirectoryClient } from "./directory-client";
import type { Profile } from "@/lib/types";

export default async function DirectoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: me }, { map: flags }, { data: members }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    getFlags(supabase),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
  ]);
  const isAdmin = me?.role === "admin";
  if (!flags.directory && !isAdmin) redirect("/dashboard");

  // Signed avatar URLs (private bucket), resolved server-side
  const list = (members as Profile[]) ?? [];
  const avatarUrls: Record<string, string> = {};
  await Promise.all(
    list
      .filter((p) => p.avatar_path)
      .map(async (p) => {
        const { data } = await supabase.storage.from("avatars").createSignedUrl(p.avatar_path, 3600);
        if (data?.signedUrl) avatarUrls[p.id] = data.signedUrl;
      })
  );

  return (
    <DirectoryClient
      members={list}
      me={me as Profile}
      avatarUrls={avatarUrls}
      featureEnabled={!!flags.directory}
    />
  );
}
