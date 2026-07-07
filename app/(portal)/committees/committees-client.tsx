"use client";

import { useState, useTransition } from "react";
import {
  Network, Plus, ChevronDown, ChevronUp, EyeOff, Archive, ArchiveRestore,
  UserRound, Users, Trash2, FileCheck2, CalendarClock, Wallet, ListChecks,
} from "lucide-react";
import {
  Button, Card, CardBody, Badge, Input, Textarea, Select, Label, SectionTitle,
} from "@/components/ui";
import {
  createCommittee, updateCommittee, setCharterStatus, setCommitteeArchived,
  addCommitteeMember, removeCommitteeMember,
} from "@/app/actions";
import { fmtDate, displayName, cn } from "@/lib/utils";
import type { Profile, Committee, CommitteeType } from "@/lib/types";

export const TYPE_META: Record<CommitteeType, { label: string; tone: "navy" | "green" | "amber" | "violet"; defaults: { time: string; cadence: string; prereq: string } }> = {
  operational: {
    label: "Operational", tone: "navy",
    defaults: { time: "5–8 hours/month", cadence: "biweekly", prereq: "Minimum 1 year of active membership before serving as an officer" },
  },
  community: {
    label: "Community", tone: "green",
    defaults: { time: "3–5 hours/month", cadence: "monthly", prereq: "Minimum 6 months of active membership before serving as an officer" },
  },
  ad_hoc: {
    label: "Ad-Hoc", tone: "amber",
    defaults: { time: "Varies by initiative", cadence: "as_needed", prereq: "" },
  },
  event: {
    label: "Event", tone: "violet",
    defaults: { time: "Varies — heavier near event dates", cadence: "weekly", prereq: "" },
  },
};

const STATUS_TONE: Record<string, "gray" | "green" | "amber" | "red"> = {
  forming: "amber", active: "green", inactive: "gray", dissolved: "red",
};
const CHARTER_TONE: Record<string, "gray" | "amber" | "green"> = {
  draft: "gray", submitted: "amber", approved: "green",
};
const CADENCE_LABEL: Record<string, string> = {
  weekly: "Weekly", biweekly: "Twice monthly", monthly: "Monthly",
  quarterly: "Quarterly", as_needed: "As needed",
};

function Officer({ role, name, email }: { role: string; name: string; email?: string }) {
  if (!name) return null;
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="bg-navy-50 text-navy-400 rounded-full p-1.5 shrink-0"><UserRound size={13} /></span>
      <div className="min-w-0">
        <p className="text-[11px] text-navy-400 leading-none">{role}</p>
        <p className="text-sm font-semibold text-navy-800 truncate">
          {name}
          {email && <a href={`mailto:${email}`} className="text-[11px] font-normal text-bloom-700 ml-1.5">{email}</a>}
        </p>
      </div>
    </div>
  );
}

function CharterField({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wide text-navy-400">{label}</p>
      <p className="text-sm text-navy-700 whitespace-pre-wrap mt-0.5">{value}</p>
    </div>
  );
}

function money(n: number | null) {
  if (n === null || n === undefined) return "";
  return `$${Number(n).toLocaleString()}`;
}

function CommitteeForm({ committee, boardMembers, onDone }: {
  committee: Committee | null; boardMembers: Profile[]; onDone: () => void;
}) {
  const [pending, start] = useTransition();
  const [type, setType] = useState<CommitteeType>(committee?.type ?? "community");
  const [showCharter, setShowCharter] = useState(!!committee);
  const [error, setError] = useState<string | null>(null);
  const d = TYPE_META[type].defaults;

  return (
    <Card className="border-bloom-300">
      <CardBody className="pt-4">
        <form className="space-y-4"
          action={(fd) => start(async () => {
            const res = committee ? await updateCommittee(committee.id, fd) : await createCommittee(fd);
            if (!res.ok) setError(res.error);
            else onDone();
          })}>
          <SectionTitle className="text-sm">{committee ? `Edit ${committee.name}` : "Create a committee"}</SectionTitle>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <Label>Committee name *</Label>
              <Input name="name" required defaultValue={committee?.name ?? ""} placeholder="e.g. Events Committee" />
            </div>
            <div>
              <Label>Committee type *</Label>
              <Select name="type" value={type} onChange={(e) => setType(e.target.value as CommitteeType)}>
                <option value="operational">Operational</option>
                <option value="community">Community</option>
                <option value="ad_hoc">Ad-Hoc</option>
                <option value="event">Event</option>
              </Select>
            </div>
          </div>

          <div>
            <Label>Committee purpose * <span className="font-normal text-navy-300">(1–3 sentences: what it&rsquo;s responsible for)</span></Label>
            <Textarea name="purpose" required defaultValue={committee?.purpose ?? ""}
              placeholder="e.g. Plans and executes revenue-generating and member-engagement events that advance strategic growth and brand visibility." />
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <Label>Board representative *</Label>
              <Select name="board_rep_id" required defaultValue={committee?.board_rep_id ?? ""}>
                <option value="">— select a board member —</option>
                {boardMembers.map((p) => <option key={p.id} value={p.id}>{displayName(p)}</option>)}
              </Select>
            </div>
            <div>
              <Label>Executive/staff liaison</Label>
              <Input name="exec_liaison" defaultValue={committee?.exec_liaison ?? ""} placeholder="e.g. Executive Director name" />
            </div>
            <div>
              <Label>Committee chair *</Label>
              <Input name="chair_name" required defaultValue={committee?.chair_name ?? ""} placeholder="Full name (partner or member)" />
            </div>
            <div>
              <Label>Chair email</Label>
              <Input name="chair_email" type="email" defaultValue={committee?.chair_email ?? ""} />
            </div>
            <div>
              <Label>Co-chair <span className="font-normal text-navy-300">(optional)</span></Label>
              <Input name="co_chair_name" defaultValue={committee?.co_chair_name ?? ""} placeholder="Full name" />
            </div>
            <div>
              <Label>Co-chair email</Label>
              <Input name="co_chair_email" type="email" defaultValue={committee?.co_chair_email ?? ""} />
            </div>
            <div>
              <Label>Committee secretary *</Label>
              <Input name="secretary_name" required defaultValue={committee?.secretary_name ?? ""} placeholder="Full name (partner or member)" />
            </div>
            <div>
              <Label>Secretary email</Label>
              <Input name="secretary_email" type="email" defaultValue={committee?.secretary_email ?? ""} />
            </div>
            <div>
              <Label>Start date</Label>
              <Input name="start_date" type="date" defaultValue={committee?.start_date ?? ""} />
            </div>
            <div>
              <Label>Status</Label>
              <Select name="status" defaultValue={committee?.status ?? "forming"}>
                <option value="forming">Forming</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="dissolved">Dissolved</option>
              </Select>
            </div>
          </div>

          <button type="button" onClick={() => setShowCharter(!showCharter)}
            className="text-xs font-bold text-bloom-700 hover:text-bloom-800 flex items-center gap-1">
            {showCharter ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            Charter details {showCharter ? "" : "(context, scope, authority, cadence, budget…)"}
          </button>

          {showCharter && (
            <div className="space-y-3 border-l-2 border-bloom-200 pl-4">
              <div>
                <Label>Context <span className="font-normal text-navy-300">(why this committee exists now)</span></Label>
                <Textarea name="context" defaultValue={committee?.context ?? ""}
                  placeholder="Strategic priorities, challenges, or opportunities this committee addresses. What would happen if it didn't exist?" />
              </div>
              <div>
                <Label>Desired outcomes &amp; KPIs <span className="font-normal text-navy-300">(measurable, outcome-based)</span></Label>
                <Textarea name="outcomes" defaultValue={committee?.outcomes ?? ""}
                  placeholder={"e.g.\n- Achieve $X in net event revenue\n- Increase member engagement by X%\n- Deliver X programs with satisfaction ≥ 4/5"} />
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <Label>In scope</Label>
                  <Textarea name="scope_in" defaultValue={committee?.scope_in ?? ""} />
                </div>
                <div>
                  <Label>Out of scope</Label>
                  <Textarea name="scope_out" defaultValue={committee?.scope_out ?? ""} />
                </div>
              </div>
              <div>
                <Label>Authority <span className="font-normal text-navy-300">(may do / needs liaison approval / needs board approval)</span></Label>
                <Textarea name="authority" defaultValue={committee?.authority ?? ""}
                  placeholder={"This committee may: …\nRequires liaison approval for: …\nRequires board approval for: …"} />
              </div>
              <div>
                <Label>Annual objectives / work plan priorities</Label>
                <Textarea name="objectives" defaultValue={committee?.objectives ?? ""} />
              </div>
              <div className="grid md:grid-cols-3 gap-3">
                <div>
                  <Label>Meeting frequency</Label>
                  <Select name="meeting_frequency" defaultValue={committee?.meeting_frequency ?? d.cadence}>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Twice monthly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="as_needed">As needed</option>
                  </Select>
                </div>
                <div>
                  <Label>Meeting duration</Label>
                  <Input name="meeting_duration" defaultValue={committee?.meeting_duration ?? ""} placeholder="e.g. 60 minutes" />
                </div>
                <div>
                  <Label>Reporting schedule</Label>
                  <Input name="reporting_schedule" defaultValue={committee?.reporting_schedule ?? ""} placeholder="e.g. Monthly written update to board rep" />
                </div>
                <div>
                  <Label>Member term length</Label>
                  <Input name="term_length" defaultValue={committee?.term_length ?? ""} placeholder="e.g. 1 year, renewable" />
                </div>
                <div>
                  <Label>Max committee size</Label>
                  <Input name="max_size" type="number" min={1} defaultValue={committee?.max_size ?? ""} />
                </div>
                <div>
                  <Label>Public events target / year</Label>
                  <Input name="public_events_target" type="number" min={0} defaultValue={committee?.public_events_target ?? 1} />
                </div>
                <div>
                  <Label>Time commitment</Label>
                  <Input name="time_commitment" defaultValue={committee?.time_commitment || d.time} />
                </div>
                <div>
                  <Label>Annual budget</Label>
                  <Input name="annual_budget" defaultValue={committee?.annual_budget ?? ""} placeholder="$" />
                </div>
                <div>
                  <Label>Revenue target</Label>
                  <Input name="revenue_target" defaultValue={committee?.revenue_target ?? ""} placeholder="$" />
                </div>
                <div>
                  <Label>Spend needing approval above</Label>
                  <Input name="budget_threshold" defaultValue={committee?.budget_threshold ?? ""} placeholder="$" />
                </div>
              </div>
              <div>
                <Label>Officer prerequisite</Label>
                <Input name="officer_prerequisite" defaultValue={committee?.officer_prerequisite || d.prereq}
                  placeholder="e.g. Minimum 6 months of active membership" />
              </div>
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : committee ? "Save changes" : "Create committee"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function CommitteeCard({ c, me, boardMembers }: { c: Committee; me: Profile; boardMembers: Profile[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [, start] = useTransition();
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces
  const canManage = isAdmin || c.board_rep_id === me.id;
  const t = TYPE_META[c.type];
  const roster = c.committee_members ?? [];

  if (editing) return <CommitteeForm committee={c} boardMembers={boardMembers} onDone={() => setEditing(false)} />;

  return (
    <Card className={cn(c.archived && "opacity-60")}>
      <CardBody className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone={t.tone}>{t.label}</Badge>
              <Badge tone={STATUS_TONE[c.status]}>{c.status}</Badge>
              <Badge tone={CHARTER_TONE[c.charter_status]}>
                <FileCheck2 size={11} /> Charter: {c.charter_status}
              </Badge>
              {c.archived && <Badge tone="gray">archived</Badge>}
            </div>
            <h3 className="font-bold text-navy-800 mt-2">{c.name}</h3>
            {c.purpose && <p className="text-sm text-navy-500 mt-1">{c.purpose}</p>}
          </div>
          <button onClick={() => setOpen(!open)} className="text-navy-400 hover:text-navy-600 p-1 shrink-0"
            aria-label={open ? "Collapse" : "Expand"}>
            {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <Officer role="Board Representative" name={displayName(c.board_rep) !== "Unknown" ? displayName(c.board_rep) : ""} />
          <Officer role="Chair" name={c.chair_name} email={c.chair_email} />
          {c.co_chair_name && <Officer role="Co-Chair" name={c.co_chair_name} email={c.co_chair_email} />}
          <Officer role="Secretary" name={c.secretary_name} email={c.secretary_email} />
        </div>

        {open && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-2 text-[11px] text-navy-500">
              <span className="inline-flex items-center gap-1 bg-navy-50 rounded-full px-2.5 py-1">
                <CalendarClock size={11} /> {CADENCE_LABEL[c.meeting_frequency]}
                {c.meeting_duration && ` · ${c.meeting_duration}`}
              </span>
              {c.time_commitment && (
                <span className="bg-navy-50 rounded-full px-2.5 py-1">{c.time_commitment}</span>
              )}
              {c.start_date && (
                <span className="bg-navy-50 rounded-full px-2.5 py-1">Started {fmtDate(c.start_date)}</span>
              )}
              {c.max_size && (
                <span className="bg-navy-50 rounded-full px-2.5 py-1">Max {c.max_size} members</span>
              )}
              {(c.annual_budget !== null || c.revenue_target !== null) && (
                <span className="inline-flex items-center gap-1 bg-navy-50 rounded-full px-2.5 py-1">
                  <Wallet size={11} />
                  {c.annual_budget !== null && `Budget ${money(c.annual_budget)}`}
                  {c.annual_budget !== null && c.revenue_target !== null && " · "}
                  {c.revenue_target !== null && `Target ${money(c.revenue_target)}`}
                </span>
              )}
              {c.public_events_target > 0 && (
                <span className="bg-navy-50 rounded-full px-2.5 py-1">{c.public_events_target} public event{c.public_events_target > 1 ? "s" : ""}/yr</span>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <CharterField label="Context" value={c.context} />
              <CharterField label="Desired outcomes & KPIs" value={c.outcomes} />
              <CharterField label="In scope" value={c.scope_in} />
              <CharterField label="Out of scope" value={c.scope_out} />
              <CharterField label="Authority" value={c.authority} />
              <CharterField label="Annual objectives" value={c.objectives} />
              <CharterField label="Reporting" value={c.reporting_schedule} />
              <CharterField label="Officer prerequisite" value={c.officer_prerequisite} />
              <CharterField label="Term structure" value={c.term_length} />
              {c.budget_threshold !== null && (
                <CharterField label="Spend needing approval above" value={money(c.budget_threshold)} />
              )}
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-navy-400 flex items-center gap-1 mb-1.5">
                <Users size={12} /> Roster ({roster.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {roster.map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1.5 bg-white border border-navy-100 rounded-full pl-3 pr-1.5 py-1 text-xs text-navy-700">
                    {m.name}
                    {m.member_role !== "Member" && <span className="text-navy-300">· {m.member_role}</span>}
                    {canManage && (
                      <button onClick={() => start(async () => { await removeCommitteeMember(m.id); })}
                        aria-label={`Remove ${m.name}`} className="text-navy-300 hover:text-red-500 p-0.5">
                        <Trash2 size={11} />
                      </button>
                    )}
                  </span>
                ))}
                {roster.length === 0 && <p className="text-xs text-navy-400">No roster yet.</p>}
              </div>
              {canManage && !addingMember && (
                <button onClick={() => setAddingMember(true)}
                  className="text-xs font-semibold text-bloom-700 hover:text-bloom-800 mt-2">+ Add member</button>
              )}
              {canManage && addingMember && (
                <form className="flex flex-wrap gap-2 mt-2 items-end"
                  action={async (fd) => { await addCommitteeMember(c.id, fd); setAddingMember(false); }}>
                  <Input name="name" required placeholder="Name" className="h-9 text-xs w-40" />
                  <Input name="email" type="email" placeholder="Email (optional)" className="h-9 text-xs w-48" />
                  <Input name="member_role" placeholder="Role (default: Member)" className="h-9 text-xs w-40" />
                  <Button size="sm" type="submit">Add</Button>
                  <Button size="sm" variant="ghost" type="button" onClick={() => setAddingMember(false)}>Cancel</Button>
                </form>
              )}
            </div>

            {canManage && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-navy-50">
                <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>Edit committee</Button>
                {c.charter_status === "draft" && (
                  <Button size="sm" variant="secondary"
                    onClick={() => start(async () => { await setCharterStatus(c.id, "submitted"); })}>
                    <ListChecks size={13} /> Submit charter
                  </Button>
                )}
                {c.charter_status === "submitted" && isAdmin && (
                  <Button size="sm" variant="accent"
                    onClick={() => start(async () => { await setCharterStatus(c.id, "approved"); })}>
                    <FileCheck2 size={13} /> Approve charter
                  </Button>
                )}
                {isAdmin && (
                  <Button size="sm" variant="ghost"
                    onClick={() => start(async () => { await setCommitteeArchived(c.id, !c.archived); })}>
                    {c.archived ? <><ArchiveRestore size={13} /> Restore</> : <><Archive size={13} /> Archive</>}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export function CommitteesClient({ committees, boardMembers, me, featureEnabled }: {
  committees: Committee[]; boardMembers: Profile[]; me: Profile; featureEnabled: boolean;
}) {
  const [creating, setCreating] = useState(false);
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces
  const groups: CommitteeType[] = ["operational", "community", "event", "ad_hoc"];

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
            <Network size={22} className="text-bloom-500" /> Committees
          </h1>
          <p className="text-sm text-navy-400">Charters, officers, and rosters — with board oversight built in.</p>
        </div>
        {isAdmin && !creating && (
          <Button size="sm" onClick={() => setCreating(true)}><Plus size={14} /> New committee</Button>
        )}
      </header>

      {!featureEnabled && isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-sm text-amber-900 flex items-center gap-2">
          <EyeOff size={15} /> This module is currently hidden from members. Enable it in Admin → Features.
        </div>
      )}

      {creating && <CommitteeForm committee={null} boardMembers={boardMembers} onDone={() => setCreating(false)} />}

      {groups.map((g) => {
        const list = committees.filter((c) => c.type === g);
        if (list.length === 0) return null;
        return (
          <section key={g} className="space-y-3">
            <h2 className="font-bold text-navy-700">{TYPE_META[g].label} Committees</h2>
            {list.map((c) => <CommitteeCard key={c.id} c={c} me={me} boardMembers={boardMembers} />)}
          </section>
        );
      })}

      {committees.length === 0 && !creating && (
        <Card><CardBody className="py-8 text-center text-sm text-navy-400">
          No committees yet{isAdmin ? " — create the first one." : "."}
        </CardBody></Card>
      )}
    </div>
  );
}
