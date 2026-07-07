import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getFlags } from "@/lib/flags";
import { Card, CardBody, Badge, SectionTitle, ROCK_STATUS_META } from "@/components/ui";
import { Megaphone, Target, CalendarDays, ChevronRight, Flag, ClipboardList, AlertTriangle } from "lucide-react";
import { fmtDate, fmtDateTime, displayName } from "@/lib/utils";
import type { Bulletin, Rock, Meeting, Milestone, Profile } from "@/lib/types";

interface ActionRow {
  id: string;
  title: string;
  due_date: string | null;
  status: string;
}

// Personalized: every section below is scoped to the signed-in board member's assignments.
export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [{ map: flags }, { data: profile }] = await Promise.all([
    getFlags(supabase),
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
  ]);

  const [{ data: bulletins }, { data: myGoals }, { data: meetings }, { data: myMilestones }, { data: myActions }] =
    await Promise.all([
      flags.bulletins
        ? supabase
            .from("bulletins")
            .select("*, author:profiles!bulletins_author_id_fkey(*)")
            .order("pinned", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(5)
        : Promise.resolve({ data: [] as Bulletin[] }),
      supabase
        .from("rocks")
        .select("*")
        .eq("archived", false)
        .eq("owner_id", user!.id)
        .order("type")
        .order("created_at"),
      flags.meetings
        ? supabase
            .from("meetings")
            .select("*")
            .gte("starts_at", new Date().toISOString())
            .order("starts_at")
            .limit(4)
        : Promise.resolve({ data: [] as Meeting[] }),
      supabase
        .from("milestones")
        .select("*, rock:rocks!milestones_rock_id_fkey(title)")
        .eq("owner_id", user!.id)
        .neq("status", "done")
        .order("committed_date")
        .limit(6),
      flags.action_items
        ? supabase
            .from("action_items")
            .select("id, title, due_date, status")
            .eq("assignee_id", user!.id)
            .neq("status", "done")
            .order("due_date", { ascending: true, nullsFirst: false })
            .limit(5)
        : Promise.resolve({ data: [] as ActionRow[] }),
    ]);

  const today = new Date().toISOString().slice(0, 10);
  const goals = (myGoals as Rock[]) ?? [];
  const milestones = ((myMilestones as unknown) as (Milestone & { rock: { title: string } | null })[]) ?? [];
  const actions = (myActions as ActionRow[]) ?? [];
  const firstName = (profile?.full_name || profile?.email || "").split(" ")[0].split("@")[0];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-navy-800">
          {firstName ? `Welcome, ${firstName}` : "My Dashboard"}
        </h1>
        <p className="text-sm text-navy-400">Your assignments at a glance.</p>
      </header>

      {((bulletins as Bulletin[]) ?? []).length > 0 && (
        <div className="space-y-2">
          {(bulletins as Bulletin[]).map((b) => (
            <div key={b.id}
              className="bg-bloom-50 border border-bloom-200 rounded-2xl px-4 py-3 flex gap-3 items-start">
              <span className="bg-bloom-400 text-navy-900 rounded-lg p-1.5 mt-0.5 shrink-0">
                <Megaphone size={16} />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-navy-800 text-sm">{b.title}</p>
                <p className="text-sm text-navy-600 mt-0.5 whitespace-pre-wrap">{b.body}</p>
                <p className="text-[11px] text-navy-400 mt-1">
                  {displayName(b.author)} · {fmtDate(b.created_at)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardBody className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <SectionTitle className="flex items-center gap-2 text-base">
                <Target size={18} className="text-bloom-500" /> Your goals
              </SectionTitle>
              <Link href="/goals" className="text-xs font-semibold text-navy-500 hover:text-navy-700 flex items-center">
                All goals <ChevronRight size={14} />
              </Link>
            </div>
            <div className="space-y-2.5">
              {goals.length === 0 && (
                <p className="text-sm text-navy-400">No goals assigned to you this quarter.</p>
              )}
              {goals.map((r) => (
                <Link key={r.id} href="/goals" className="flex items-center justify-between gap-2 group">
                  <span className="text-sm text-navy-700 group-hover:text-navy-900 truncate">
                    {r.title}
                    <span className="text-navy-300"> · {r.type === "core" ? "Core" : "Individual"}</span>
                  </span>
                  <Badge tone={ROCK_STATUS_META[r.status].tone}>{ROCK_STATUS_META[r.status].label}</Badge>
                </Link>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <SectionTitle className="flex items-center gap-2 text-base">
                <CalendarDays size={18} className="text-bloom-500" /> Upcoming
              </SectionTitle>
              <Link href="/calendar" className="text-xs font-semibold text-navy-500 hover:text-navy-700 flex items-center">
                Calendar <ChevronRight size={14} />
              </Link>
            </div>
            <div className="space-y-2.5">
              {((meetings as Meeting[]) ?? []).map((m) => (
                <Link key={m.id} href={`/meetings/${m.id}`} className="flex items-center justify-between gap-2 group">
                  <span className="text-sm text-navy-700 group-hover:text-navy-900 truncate">{m.title}</span>
                  <span className="text-xs text-navy-400 shrink-0">{fmtDateTime(m.starts_at)}</span>
                </Link>
              ))}
              {((meetings as Meeting[]) ?? []).length === 0 && (
                <p className="text-sm text-navy-400">No upcoming meetings.</p>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody className="pt-5">
          <SectionTitle className="flex items-center gap-2 text-base mb-3">
            <Flag size={18} className="text-bloom-500" /> Your committed milestones
          </SectionTitle>
          <div className="divide-y divide-navy-50">
            {milestones.map((m) => {
              const overdue = m.committed_date < today;
              return (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-navy-700 truncate">{m.description}</p>
                    <p className="text-[11px] text-navy-400">{m.rock?.title ?? ""}</p>
                  </div>
                  <Badge tone={overdue ? "red" : "navy"}>
                    {overdue && <AlertTriangle size={11} />} {fmtDate(m.committed_date)}
                  </Badge>
                </div>
              );
            })}
            {milestones.length === 0 && (
              <p className="text-sm text-navy-400 py-2">No milestones assigned to you.</p>
            )}
          </div>
        </CardBody>
      </Card>

      {actions.length > 0 && (
        <Card>
          <CardBody className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <SectionTitle className="flex items-center gap-2 text-base">
                <ClipboardList size={18} className="text-bloom-500" /> Your open action items
              </SectionTitle>
              <Link href="/actions" className="text-xs font-semibold text-navy-500 hover:text-navy-700 flex items-center">
                All actions <ChevronRight size={14} />
              </Link>
            </div>
            <div className="space-y-2.5">
              {actions.map((a) => {
                const overdue = a.due_date && a.due_date < today;
                return (
                  <Link key={a.id} href="/actions" className="flex items-center justify-between gap-2 group">
                    <span className="text-sm text-navy-700 group-hover:text-navy-900 truncate">{a.title}</span>
                    {a.due_date && (
                      <Badge tone={overdue ? "red" : "navy"}>
                        {overdue && <AlertTriangle size={11} />} {fmtDate(a.due_date)}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
