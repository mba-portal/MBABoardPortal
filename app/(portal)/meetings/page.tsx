import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, Badge } from "@/components/ui";
import { Users, MapPin, ChevronRight, Gavel } from "lucide-react";
import { fmtDateTime } from "@/lib/utils";
import type { Meeting, Motion } from "@/lib/types";

export default async function MeetingsPage() {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [{ data: upcoming }, { data: past }, { data: openMotions }] = await Promise.all([
    supabase.from("meetings").select("*, attendance(member_id, rsvp)").gte("starts_at", nowIso).order("starts_at"),
    supabase.from("meetings").select("*").lt("starts_at", nowIso).order("starts_at", { ascending: false }).limit(10),
    supabase.from("motions").select("*").eq("status", "open").order("created_at", { ascending: false }),
  ]);

  const MeetingRow = ({ m }: { m: Meeting }) => (
    <Link href={`/meetings/${m.id}`}
      className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-navy-50/60 group min-h-[56px]">
      <div className="min-w-0">
        <p className="font-semibold text-navy-800 text-sm truncate">{m.title}</p>
        <p className="text-xs text-navy-400 flex items-center gap-2 mt-0.5">
          {fmtDateTime(m.starts_at)}
          {m.location && (<span className="inline-flex items-center gap-0.5"><MapPin size={11} /> {m.location}</span>)}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge tone={m.type === "board" ? "navy" : "green"}>
          {m.type === "board" ? "Board Meeting" : "Committee"}
        </Badge>
        <ChevronRight size={16} className="text-navy-300 group-hover:text-navy-500" />
      </div>
    </Link>
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
          <Users size={22} className="text-bloom-500" /> Meetings
        </h1>
        <p className="text-sm text-navy-400">Agendas, minutes, attendance, and motions.</p>
      </header>

      {((openMotions as Motion[]) ?? []).length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
          <p className="text-sm font-semibold text-amber-900 flex items-center gap-2">
            <Gavel size={15} /> {openMotions!.length} open motion{openMotions!.length > 1 && "s"} awaiting votes
          </p>
          <ul className="mt-1 space-y-0.5">
            {(openMotions as Motion[]).map((mo) => (
              <li key={mo.id} className="text-xs text-amber-800">
                <Link className="underline underline-offset-2"
                  href={mo.meeting_id ? `/meetings/${mo.meeting_id}` : "/meetings"}>
                  {mo.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <section>
        <h2 className="font-bold text-navy-700 mb-2">Upcoming</h2>
        <Card className="divide-y divide-navy-50 overflow-hidden">
          {((upcoming as Meeting[]) ?? []).map((m) => <MeetingRow key={m.id} m={m} />)}
          {((upcoming as Meeting[]) ?? []).length === 0 && (
            <CardBody className="py-6 text-sm text-navy-400 text-center">No upcoming meetings scheduled.</CardBody>
          )}
        </Card>
      </section>

      <section>
        <h2 className="font-bold text-navy-700 mb-2">Past</h2>
        <Card className="divide-y divide-navy-50 overflow-hidden">
          {((past as Meeting[]) ?? []).map((m) => <MeetingRow key={m.id} m={m} />)}
          {((past as Meeting[]) ?? []).length === 0 && (
            <CardBody className="py-6 text-sm text-navy-400 text-center">No past meetings.</CardBody>
          )}
        </Card>
      </section>
    </div>
  );
}
