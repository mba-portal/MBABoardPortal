import { createClient } from "@/lib/supabase/server";
import { CalendarClient, type CalEvent } from "./calendar-client";
import type { Meeting, Milestone } from "@/lib/types";

export default async function CalendarPage() {
  const supabase = await createClient();

  const [{ data: meetings }, { data: milestones }] = await Promise.all([
    supabase.from("meetings").select("*").order("starts_at"),
    supabase
      .from("milestones")
      .select("*, rock:rocks!milestones_rock_id_fkey(title), owner:profiles!milestones_owner_id_fkey(*)")
      .order("committed_date"),
  ]);

  const events: CalEvent[] = [
    ...((meetings as Meeting[]) ?? []).map((m) => ({
      id: `mt-${m.id}`,
      date: m.starts_at.slice(0, 10),
      title: m.title,
      kind: m.type === "board" ? ("board" as const) : ("committee" as const),
      href: `/meetings/${m.id}`,
      time: new Date(m.starts_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
    })),
    ...(((milestones as unknown) as (Milestone & { rock: { title: string } | null })[]) ?? []).map((m) => ({
      id: `ms-${m.id}`,
      date: m.committed_date,
      title: m.description,
      kind: "milestone" as const,
      href: "/goals",
      time: m.rock?.title ?? "",
    })),
  ];

  return <CalendarClient events={events} />;
}
