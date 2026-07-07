"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft, MapPin, Clock, Plus, Gavel, CheckCircle2, XCircle, MinusCircle,
  UserCheck, FileText, LockKeyhole,
} from "lucide-react";
import {
  Button, Card, CardBody, Badge, Input, Textarea, Select, Label, SectionTitle,
} from "@/components/ui";
import {
  addAgendaItem, saveAgendaMinutes, finalizeMinutes, setRsvp, markPresent,
  createMotion, castVote, closeMotion,
} from "@/app/actions";
import { fmtDateTime, displayName, cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Meeting, Profile, Motion, AgendaItem } from "@/lib/types";

function QuorumBar({ meeting, members }: { meeting: Meeting; members: Profile[] }) {
  const total = members.length;
  const present = (meeting.attendance ?? []).filter((a) => a.present).length;
  const yes = (meeting.attendance ?? []).filter((a) => a.rsvp === "yes").length;
  const needed = Math.floor(total / 2) + 1;
  const hasQuorum = present >= needed;
  return (
    <div className={cn(
      "rounded-2xl px-4 py-3 border flex items-center justify-between gap-3",
      hasQuorum ? "bg-bloom-50 border-bloom-200" : "bg-navy-50 border-navy-100"
    )}>
      <div className="text-sm">
        <p className="font-bold text-navy-800">
          Quorum {hasQuorum ? "reached" : "not yet reached"}
        </p>
        <p className="text-xs text-navy-500">
          {present} of {total} present · {needed} needed · {yes} RSVP’d yes
        </p>
      </div>
      <Badge tone={hasQuorum ? "green" : "gray"}>{hasQuorum ? "Valid to vote" : "Waiting"}</Badge>
    </div>
  );
}

function AgendaSection({ meeting, me, members }: { meeting: Meeting; me: Profile; members: Profile[] }) {
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces
  const [adding, setAdding] = useState(false);
  const [editingMinutes, setEditingMinutes] = useState<string | null>(null);
  const [minutesDraft, setMinutesDraft] = useState("");
  const [pending, start] = useTransition();
  const items = [...(meeting.agenda_items ?? [])].sort((a, b) => a.position - b.position);
  const totalMin = items.reduce((s, i) => s + i.time_minutes, 0);

  return (
    <Card>
      <CardBody className="pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <SectionTitle className="text-base flex items-center gap-2">
            <FileText size={17} className="text-bloom-500" /> Agenda &amp; minutes
          </SectionTitle>
          <div className="flex items-center gap-2">
            <Badge tone="gray"><Clock size={11} /> {totalMin} min</Badge>
            {meeting.minutes_finalized && <Badge tone="navy"><LockKeyhole size={11} /> Minutes finalized</Badge>}
          </div>
        </div>

        <ol className="space-y-2">
          {items.map((item: AgendaItem, idx) => (
            <li key={item.id} className="border border-navy-100 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy-800">
                  <span className="text-navy-300 mr-1.5">{idx + 1}.</span>{item.title}
                </p>
                <div className="flex items-center gap-2 shrink-0 text-xs text-navy-400">
                  <span>{item.time_minutes} min</span>
                  {item.presenter && <span>· {displayName(item.presenter)}</span>}
                </div>
              </div>
              {item.minutes && editingMinutes !== item.id && (
                <p className="text-sm text-navy-600 bg-navy-50 rounded-lg px-3 py-2 mt-2 whitespace-pre-wrap">{item.minutes}</p>
              )}
              {isAdmin && !meeting.minutes_finalized && (
                editingMinutes === item.id ? (
                  <div className="mt-2 space-y-2">
                    <Textarea value={minutesDraft} onChange={(e) => setMinutesDraft(e.target.value)}
                      placeholder="Minutes for this item…" />
                    <div className="flex gap-2">
                      <Button size="sm" disabled={pending}
                        onClick={() => start(async () => {
                          await saveAgendaMinutes(item.id, meeting.id, minutesDraft);
                          setEditingMinutes(null);
                        })}>Save minutes</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingMinutes(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <button className="text-xs font-semibold text-bloom-700 hover:text-bloom-800 mt-2"
                    onClick={() => { setEditingMinutes(item.id); setMinutesDraft(item.minutes); }}>
                    {item.minutes ? "Edit minutes" : "Capture minutes"}
                  </button>
                )
              )}
            </li>
          ))}
          {items.length === 0 && <p className="text-sm text-navy-400">No agenda items yet.</p>}
        </ol>

        {isAdmin && !adding && !meeting.minutes_finalized && (
          <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
            <Plus size={14} /> Agenda item
          </Button>
        )}
        {isAdmin && adding && (
          <form className="border border-dashed border-navy-200 rounded-xl p-3 space-y-3"
            action={async (fd) => {
              fd.set("position", String(items.length + 1));
              await addAgendaItem(meeting.id, fd);
              setAdding(false);
            }}>
            <div>
              <Label>Item title</Label>
              <Input name="title" required placeholder="e.g. Treasurer’s report" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Time (minutes)</Label>
                <Input name="time_minutes" type="number" min={1} defaultValue={10} />
              </div>
              <div>
                <Label>Presenter</Label>
                <Select name="presenter_id" defaultValue="">
                  <option value="">—</option>
                  {members.map((p) => <option key={p.id} value={p.id}>{displayName(p)}</option>)}
                </Select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" type="submit">Add item</Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setAdding(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {isAdmin && items.length > 0 && (
          <Button size="sm" variant={meeting.minutes_finalized ? "secondary" : "primary"}
            onClick={() => start(async () => { await finalizeMinutes(meeting.id, !meeting.minutes_finalized); })}>
            <LockKeyhole size={14} />
            {meeting.minutes_finalized ? "Reopen minutes" : "Finalize minutes"}
          </Button>
        )}
      </CardBody>
    </Card>
  );
}

function AttendanceSection({ meeting, me, members }: { meeting: Meeting; me: Profile; members: Profile[] }) {
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces
  const [, start] = useTransition();
  const byMember = new Map((meeting.attendance ?? []).map((a) => [a.member_id, a]));
  const mine = byMember.get(me.id);

  return (
    <Card>
      <CardBody className="pt-4 space-y-3">
        <SectionTitle className="text-base flex items-center gap-2">
          <UserCheck size={17} className="text-bloom-500" /> Attendance &amp; RSVP
        </SectionTitle>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-navy-500">Your RSVP:</span>
          {(["yes", "tentative", "no"] as const).map((v) => (
            <button key={v}
              onClick={() => start(async () => { await setRsvp(meeting.id, v); })}
              className={cn(
                "px-3 h-9 rounded-full text-xs font-semibold border transition-colors",
                mine?.rsvp === v
                  ? "bg-navy-700 text-white border-navy-700"
                  : "bg-white text-navy-600 border-navy-200 hover:border-navy-400"
              )}>
              {v === "yes" ? "Attending" : v === "tentative" ? "Tentative" : "Can’t attend"}
            </button>
          ))}
        </div>

        <div className="divide-y divide-navy-50">
          {members.map((p) => {
            const a = byMember.get(p.id);
            return (
              <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                <span className="text-sm text-navy-700">{displayName(p)}</span>
                <div className="flex items-center gap-2">
                  {a?.rsvp && (
                    <Badge tone={a.rsvp === "yes" ? "green" : a.rsvp === "no" ? "red" : "amber"}>
                      RSVP: {a.rsvp}
                    </Badge>
                  )}
                  {isAdmin ? (
                    <button
                      onClick={() => start(async () => { await markPresent(meeting.id, p.id, !a?.present); })}
                      className={cn(
                        "text-xs font-semibold px-2.5 h-8 rounded-full border",
                        a?.present
                          ? "bg-bloom-100 text-bloom-800 border-bloom-300"
                          : "bg-white text-navy-400 border-navy-200 hover:border-navy-400"
                      )}>
                      {a?.present ? "Present" : "Mark present"}
                    </button>
                  ) : (
                    a?.present && <Badge tone="green">Present</Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}

function MotionCard({ motion, me, members }: { motion: Motion; me: Profile; members: Profile[] }) {
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces
  const [, start] = useTransition();
  const votes = motion.votes ?? [];
  const mine = votes.find((v) => v.member_id === me.id);
  const tally = {
    for: votes.filter((v) => v.choice === "for").length,
    against: votes.filter((v) => v.choice === "against").length,
    abstain: votes.filter((v) => v.choice === "abstain").length,
  };
  const open = motion.status === "open";

  return (
    <div className="border border-navy-100 rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-navy-800 text-sm">{motion.title}</p>
          {motion.description && <p className="text-xs text-navy-500 mt-0.5">{motion.description}</p>}
        </div>
        <Badge tone={open ? "amber" : motion.status === "passed" ? "green" : motion.status === "failed" ? "red" : "gray"}>
          {motion.status}
        </Badge>
      </div>

      <div className="flex items-center gap-3 text-xs text-navy-500">
        <span className="inline-flex items-center gap-1"><CheckCircle2 size={13} className="text-bloom-600" /> {tally.for} for</span>
        <span className="inline-flex items-center gap-1"><XCircle size={13} className="text-red-500" /> {tally.against} against</span>
        <span className="inline-flex items-center gap-1"><MinusCircle size={13} className="text-navy-300" /> {tally.abstain} abstain</span>
        <span className="text-navy-300">· {votes.length}/{members.length} voted</span>
      </div>

      {open ? (
        <div className="flex flex-wrap items-center gap-2">
          {(["for", "against", "abstain"] as const).map((c) => (
            <button key={c}
              onClick={() => start(async () => { await castVote(motion.id, c); })}
              className={cn(
                "px-3 h-9 rounded-full text-xs font-semibold border capitalize",
                mine?.choice === c
                  ? "bg-navy-700 text-white border-navy-700"
                  : "bg-white text-navy-600 border-navy-200 hover:border-navy-400"
              )}>
              {c === "for" ? "Vote for" : c === "against" ? "Vote against" : "Abstain"}
            </button>
          ))}
          {isAdmin && (
            <span className="ml-auto flex gap-1.5">
              <Button size="sm" variant="secondary"
                onClick={() => start(async () => { await closeMotion(motion.id, "passed"); })}>Close: passed</Button>
              <Button size="sm" variant="ghost"
                onClick={() => start(async () => { await closeMotion(motion.id, "failed"); })}>failed</Button>
            </span>
          )}
        </div>
      ) : (
        <p className="text-[11px] text-navy-400 flex items-center gap-1">
          <LockKeyhole size={11} /> Voting closed{motion.decided_at ? ` · ${fmtDateTime(motion.decided_at)}` : ""} — resolution recorded in the audit log.
        </p>
      )}
    </div>
  );
}

export interface PacketDoc {
  id: string;
  name: string;
  storage_path: string;
  folder: string;
}

function PacketSection({ packet }: { packet: PacketDoc[] }) {
  const supabase = createClient();
  async function download(d: PacketDoc) {
    const { data } = await supabase.storage.from("board-documents").createSignedUrl(d.storage_path, 120);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  }
  return (
    <Card>
      <CardBody className="pt-4">
        <SectionTitle className="text-base flex items-center gap-2 mb-2">
          <FileText size={17} className="text-bloom-500" /> Board packet
        </SectionTitle>
        <div className="divide-y divide-navy-50">
          {packet.map((d) => (
            <button key={d.id} onClick={() => download(d)}
              className="w-full flex items-center justify-between gap-2 py-2.5 text-left group min-h-[44px]">
              <span className="text-sm text-navy-700 group-hover:text-navy-900 truncate">{d.name}</span>
              <span className="text-xs font-semibold text-bloom-700 shrink-0">Download</span>
            </button>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

export function MeetingDetail({ meeting, me, members, showMotions, packet }: { meeting: Meeting; me: Profile; members: Profile[]; showMotions: boolean; packet: PacketDoc[] }) {
  const [newMotion, setNewMotion] = useState(false);
  const motions = meeting.motions ?? [];

  return (
    <div className="space-y-5">
      <Link href="/meetings" className="inline-flex items-center gap-1 text-xs font-semibold text-navy-500 hover:text-navy-700">
        <ArrowLeft size={14} /> All meetings
      </Link>

      <header className="space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone={meeting.type === "board" ? "navy" : "green"}>
            {meeting.type === "board" ? "Board Meeting" : "Committee Check-in"}
          </Badge>
        </div>
        <h1 className="text-2xl font-bold text-navy-800">{meeting.title}</h1>
        <p className="text-sm text-navy-400 flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1"><Clock size={13} /> {fmtDateTime(meeting.starts_at)}</span>
          {meeting.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {meeting.location}</span>}
        </p>
        {meeting.description && <p className="text-sm text-navy-500">{meeting.description}</p>}
      </header>

      <QuorumBar meeting={meeting} members={members} />
      {packet.length > 0 && <PacketSection packet={packet} />}
      <AgendaSection meeting={meeting} me={me} members={members} />
      <AttendanceSection meeting={meeting} me={me} members={members} />

      {showMotions && (
      <Card>
        <CardBody className="pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <SectionTitle className="text-base flex items-center gap-2">
              <Gavel size={17} className="text-bloom-500" /> Motions &amp; resolutions
            </SectionTitle>
            {!newMotion && (
              <Button size="sm" variant="secondary" onClick={() => setNewMotion(true)}>
                <Plus size={14} /> Move a motion
              </Button>
            )}
          </div>

          {newMotion && (
            <form className="border border-dashed border-navy-200 rounded-xl p-3 space-y-3"
              action={async (fd) => {
                await createMotion(meeting.id, fd);
                setNewMotion(false);
              }}>
              <div>
                <Label>Motion</Label>
                <Input name="title" required placeholder="e.g. Approve FY2027 budget" />
              </div>
              <div>
                <Label>Details</Label>
                <Textarea name="description" placeholder="Optional context…" />
              </div>
              <div className="flex gap-2">
                <Button size="sm" type="submit">Submit motion</Button>
                <Button size="sm" variant="ghost" type="button" onClick={() => setNewMotion(false)}>Cancel</Button>
              </div>
            </form>
          )}

          {motions.length === 0 && !newMotion && (
            <p className="text-sm text-navy-400">No motions for this meeting.</p>
          )}
          {motions.map((mo) => <MotionCard key={mo.id} motion={mo} me={me} members={members} />)}
        </CardBody>
      </Card>
      )}
    </div>
  );
}
