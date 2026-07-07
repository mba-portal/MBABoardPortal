import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { GitFork, UserRound, Crown } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { displayName, cn } from "@/lib/utils";
import type { Profile, Committee } from "@/lib/types";

const TYPE_TONE: Record<string, "navy" | "green" | "amber" | "violet"> = {
  operational: "navy", community: "green", ad_hoc: "amber", event: "violet",
};
const TYPE_LABEL: Record<string, string> = {
  operational: "Operational", community: "Community", ad_hoc: "Ad-Hoc", event: "Event",
};

function PersonCard({ p, avatarUrl, highlight }: { p: Profile; avatarUrl?: string; highlight: boolean }) {
  return (
    <div className={cn(
      "flex flex-col items-center text-center bg-white rounded-2xl border px-4 py-4 w-40 shadow-sm",
      highlight ? "border-navy-300" : "border-navy-100"
    )}>
      <div className="w-16 h-16 rounded-full border-[3px] border-bloom-400 bg-navy-100 overflow-hidden flex items-center justify-center mb-2">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt={displayName(p)} className="w-full h-full object-cover" />
        ) : (
          <UserRound size={28} className="text-navy-300" />
        )}
      </div>
      <p className="text-sm font-bold text-navy-800 leading-tight">{displayName(p)}</p>
      <p className="text-[11px] text-bloom-700 font-semibold mt-0.5">
        {p.board_position || (p.role === "admin" ? "Administrator" : "Board Member")}
      </p>
      {p.role === "admin" && (
        <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-navy-400">
          <Crown size={10} /> Admin
        </span>
      )}
    </div>
  );
}

export default async function OrgChartPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: me }, { map: flags }, { data: members }, { data: committees }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    getFlags(supabase),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
    supabase
      .from("committees")
      .select("*, board_rep:profiles!committees_board_rep_id_fkey(*), committee_members(id)")
      .eq("archived", false)
      .neq("status", "dissolved")
      .order("type")
      .order("name"),
  ]);
  const isAdmin = me?.role === "admin";
  if (!flags.org_chart && !isAdmin) redirect("/dashboard");

  const board = (members as Profile[]) ?? [];
  const comms = ((committees as unknown) as (Committee & { committee_members: { id: string }[] })[]) ?? [];

  const avatarUrls: Record<string, string> = {};
  await Promise.all(
    board.filter((p) => p.avatar_path).map(async (p) => {
      const { data } = await supabase.storage.from("avatars").createSignedUrl(p.avatar_path, 3600);
      if (data?.signedUrl) avatarUrls[p.id] = data.signedUrl;
    })
  );

  return (
    <div className="space-y-2">
      <header className="text-center mb-4">
        <h1 className="text-2xl font-bold text-navy-800 flex items-center justify-center gap-2">
          <GitFork size={22} className="text-bloom-500" /> Organization Chart
        </h1>
        <p className="text-sm text-navy-400 mt-1">Generated live from the board directory and committee records.</p>
      </header>

      <section>
        <div className="flex items-center gap-3 mb-4">
          <span className="flex-1 h-px bg-navy-200" />
          <span className="text-xs font-bold tracking-[0.3em] text-navy-500 uppercase">Board of Directors</span>
          <span className="flex-1 h-px bg-navy-200" />
        </div>
        <div className="flex flex-wrap justify-center gap-4">
          {board.map((p) => (
            <PersonCard key={p.id} p={p} avatarUrl={avatarUrls[p.id]} highlight={p.role === "admin"} />
          ))}
        </div>
      </section>

      <div className="flex justify-center py-1" aria-hidden="true">
        <span className="w-px h-10 bg-navy-200" />
      </div>

      <section>
        <div className="flex items-center gap-3 mb-4">
          <span className="flex-1 h-px bg-navy-200" />
          <span className="text-xs font-bold tracking-[0.3em] text-navy-500 uppercase">Committees</span>
          <span className="flex-1 h-px bg-navy-200" />
        </div>
        {comms.length === 0 ? (
          <p className="text-center text-sm text-navy-400 py-6">No active committees yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {comms.map((c) => (
              <Card key={c.id} className="px-4 py-4 border-t-4 border-t-navy-700 rounded-t-lg">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-navy-800 text-sm leading-tight">{c.name}</p>
                  <Badge tone={TYPE_TONE[c.type]}>{TYPE_LABEL[c.type]}</Badge>
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <p className="text-navy-600">
                    <span className="text-navy-400">Board Rep:</span>{" "}
                    <span className="font-semibold">{c.board_rep ? displayName(c.board_rep) : "—"}</span>
                  </p>
                  {c.chair_name && (
                    <p className="text-navy-600"><span className="text-navy-400">Chair:</span>{" "}
                      <span className="font-semibold">{c.chair_name}</span></p>
                  )}
                  {c.co_chair_name && (
                    <p className="text-navy-600"><span className="text-navy-400">Co-Chair:</span>{" "}
                      <span className="font-semibold">{c.co_chair_name}</span></p>
                  )}
                  {c.secretary_name && (
                    <p className="text-navy-600"><span className="text-navy-400">Secretary:</span>{" "}
                      <span className="font-semibold">{c.secretary_name}</span></p>
                  )}
                  <p className="text-navy-400 pt-1">
                    {(c.committee_members?.length ?? 0)} roster member{(c.committee_members?.length ?? 0) !== 1 && "s"} · {c.status}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
