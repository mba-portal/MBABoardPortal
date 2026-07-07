import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar, BottomNav } from "@/components/portal-nav";
import { InstallBanner } from "@/components/install-banner";
import { displayName } from "@/lib/utils";
import { getFlags } from "@/lib/flags";
import type { Profile } from "@/lib/types";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { map: flags }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single<Profile>(),
    getFlags(supabase),
  ]);
  if (!profile) redirect("/login");

  // NOTE: role + flag checks here gate UI only — real enforcement is Postgres RLS.
  const isAdmin = profile.role === "admin";

  return (
    <div className="flex min-h-[calc(100dvh-24px)]">
      <Sidebar isAdmin={isAdmin} userName={displayName(profile)} flags={flags} />
      <main className="flex-1 min-w-0 pb-24 md:pb-8">
        <div className="max-w-5xl xl:max-w-7xl mx-auto px-4 md:px-8 pt-6">{children}</div>
      </main>
      <BottomNav isAdmin={isAdmin} flags={flags} />
      <InstallBanner />
    </div>
  );
}
