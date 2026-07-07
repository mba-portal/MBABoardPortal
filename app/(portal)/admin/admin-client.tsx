"use client";

import { useState, useTransition } from "react";
import {
  Settings, Archive, Megaphone, CalendarCog, Users, Plus, Trash2, ArchiveRestore, ToggleLeft,
} from "lucide-react";
import {
  Button, Card, CardBody, Badge, Input, Textarea, Select, Label, SectionTitle,
  ROCK_STATUS_META,
} from "@/components/ui";
import {
  setRockArchived, createBulletin, deleteBulletin, createMeeting, updateMeeting,
  deleteMeeting, inviteMember, setMemberRole,
} from "@/app/actions";
import { fmtDate, fmtDateTime, displayName, cn } from "@/lib/utils";
import type { Profile, Rock, Meeting, Bulletin, DirectoryUser } from "@/lib/types";
import type { FeatureFlag } from "@/lib/flags";
import { FeatureToggles } from "./features-tab";

type Tab = "rocks" | "bulletins" | "calendar" | "users" | "features";

const TABS: { id: Tab; label: string; icon: typeof Archive }[] = [
  { id: "rocks", label: "Goal Archival", icon: Archive },
  { id: "bulletins", label: "Bulletin Board", icon: Megaphone },
  { id: "calendar", label: "Calendar Manager", icon: CalendarCog },
  { id: "users", label: "User Access", icon: Users },
  { id: "features", label: "Features", icon: ToggleLeft },
];

function toLocalInputValue(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function RockArchival({ rocks }: { rocks: Rock[] }) {
  const [, start] = useTransition();
  const active = rocks.filter((r) => !r.archived);
  const archived = rocks.filter((r) => r.archived);

  const Row = ({ r }: { r: Rock }) => (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-sm text-navy-700 truncate">{r.title}</p>
        <p className="text-[11px] text-navy-400">
          {r.type === "core" ? "Core" : "Individual"} · {displayName(r.owner)} · {r.quarter}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge tone={ROCK_STATUS_META[r.status].tone}>{ROCK_STATUS_META[r.status].label}</Badge>
        <Button size="sm" variant="secondary"
          onClick={() => start(async () => { await setRockArchived(r.id, !r.archived); })}>
          {r.archived ? (<><ArchiveRestore size={13} /> Restore</>) : (<><Archive size={13} /> Archive</>)}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-navy-400 mb-1">Archived goals are hidden from the board’s Goals view but remain in the database and audit trail.</p>
        <SectionTitle className="text-sm">Active ({active.length})</SectionTitle>
        <div className="divide-y divide-navy-50">{active.map((r) => <Row key={r.id} r={r} />)}</div>
      </div>
      <div>
        <SectionTitle className="text-sm">Archived ({archived.length})</SectionTitle>
        <div className="divide-y divide-navy-50">
          {archived.map((r) => <Row key={r.id} r={r} />)}
          {archived.length === 0 && <p className="text-sm text-navy-400 py-2">Nothing archived.</p>}
        </div>
      </div>
    </div>
  );
}

function BulletinManager({ bulletins }: { bulletins: Bulletin[] }) {
  const [, start] = useTransition();
  return (
    <div className="space-y-4">
      <form className="space-y-3 border border-dashed border-navy-200 rounded-xl p-4"
        action={async (fd) => { await createBulletin(fd); }}>
        <SectionTitle className="text-sm">Post a bulletin</SectionTitle>
        <div>
          <Label>Title</Label>
          <Input name="title" required placeholder="e.g. Board packet posted for Q3 meeting" />
        </div>
        <div>
          <Label>Message</Label>
          <Textarea name="body" required placeholder="Shown at the top of every member’s dashboard." />
        </div>
        <label className="flex items-center gap-2 text-xs text-navy-600">
          <input type="checkbox" name="pinned" defaultChecked className="accent-[#13336b] w-4 h-4" />
          Pin to top (sticky)
        </label>
        <Button size="sm" type="submit"><Plus size={14} /> Publish bulletin</Button>
      </form>

      <div className="divide-y divide-navy-50">
        {bulletins.map((b) => (
          <div key={b.id} className="py-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy-800">{b.title} {b.pinned && <Badge tone="green">pinned</Badge>}</p>
              <p className="text-xs text-navy-500 mt-0.5 line-clamp-2">{b.body}</p>
              <p className="text-[11px] text-navy-400 mt-0.5">{fmtDate(b.created_at)}</p>
            </div>
            <Button size="sm" variant="ghost" aria-label="Delete bulletin"
              onClick={() => start(async () => { await deleteBulletin(b.id); })}>
              <Trash2 size={14} className="text-red-500" />
            </Button>
          </div>
        ))}
        {bulletins.length === 0 && <p className="text-sm text-navy-400 py-2">No bulletins.</p>}
      </div>
    </div>
  );
}

function CalendarManager({ meetings }: { meetings: Meeting[] }) {
  const [, start] = useTransition();
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [creating, setCreating] = useState(false);

  const MeetingForm = ({ m, onDone }: { m: Meeting | null; onDone: () => void }) => (
    <form className="space-y-3 border border-dashed border-navy-200 rounded-xl p-4"
      action={async (fd) => {
        if (m) await updateMeeting(m.id, fd);
        else await createMeeting(fd);
        onDone();
      }}>
      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <Label>Title</Label>
          <Input name="title" required defaultValue={m?.title ?? ""} placeholder="Quarterly Board Meeting" />
        </div>
        <div>
          <Label>Type</Label>
          <Select name="type" defaultValue={m?.type ?? "board"}>
            <option value="board">Board Meeting</option>
            <option value="committee">Committee Check-in</option>
          </Select>
        </div>
        <div>
          <Label>Date &amp; time</Label>
          <Input name="starts_at" type="datetime-local" required
            defaultValue={m ? toLocalInputValue(m.starts_at) : ""} />
        </div>
        <div>
          <Label>Location</Label>
          <Input name="location" defaultValue={m?.location ?? ""} placeholder="Zoom / address" />
        </div>
      </div>
      <div>
        <Label>Description</Label>
        <Textarea name="description" defaultValue={m?.description ?? ""} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" type="submit">{m ? "Save changes" : "Create meeting"}</Button>
        <Button size="sm" variant="ghost" type="button" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-navy-400">Master board meetings and committee check-ins. Milestone committed dates appear on the calendar automatically.</p>
      {!creating && !editing && (
        <Button size="sm" onClick={() => setCreating(true)}><Plus size={14} /> New meeting</Button>
      )}
      {creating && <MeetingForm m={null} onDone={() => setCreating(false)} />}
      {editing && <MeetingForm m={editing} onDone={() => setEditing(null)} />}

      <div className="divide-y divide-navy-50">
        {meetings.map((m) => (
          <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-navy-700 truncate">{m.title}</p>
              <p className="text-[11px] text-navy-400">{fmtDateTime(m.starts_at)} · {m.type === "board" ? "Board" : "Committee"}</p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Button size="sm" variant="secondary" onClick={() => { setEditing(m); setCreating(false); }}>Edit</Button>
              <Button size="sm" variant="ghost" aria-label="Delete meeting"
                onClick={() => start(async () => { await deleteMeeting(m.id); })}>
                <Trash2 size={14} className="text-red-500" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function UserDirectory({ directory, meId }: { directory: DirectoryUser[]; meId: string }) {
  const [, start] = useTransition();
  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-3 border border-dashed border-navy-200 rounded-xl p-4"
        action={async (fd) => { await inviteMember(fd); }}>
        <div className="flex-1 min-w-[200px]">
          <Label>Invite board member (email)</Label>
          <Input name="email" type="email" required placeholder="member@example.org" />
        </div>
        <div>
          <Label>Role</Label>
          <Select name="role" defaultValue="member">
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </Select>
        </div>
        <Button size="sm" type="submit"><Plus size={14} /> Invite</Button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-navy-400 border-b border-navy-100">
              <th className="py-2 pr-3 font-semibold">Member</th>
              <th className="py-2 pr-3 font-semibold">Role</th>
              <th className="py-2 pr-3 font-semibold">Last Login</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-50">
            {directory.map((u) => (
              <tr key={u.id}>
                <td className="py-2.5 pr-3">
                  <p className="font-semibold text-navy-800">{u.full_name || u.email}</p>
                  <p className="text-[11px] text-navy-400">{u.email}</p>
                </td>
                <td className="py-2.5 pr-3">
                  <Select className="h-8 w-auto text-xs" value={u.role} disabled={u.id === meId}
                    title={u.id === meId ? "You can’t change your own role" : undefined}
                    onChange={(e) => start(async () => { await setMemberRole(u.id, e.target.value as "admin" | "member"); })}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </Select>
                </td>
                <td className="py-2.5 pr-3 text-xs text-navy-500 whitespace-nowrap">
                  {u.last_sign_in_at ? fmtDateTime(u.last_sign_in_at) : <span className="text-navy-300">Never</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-navy-400">
        Last login is read from Supabase Auth (auth.users.last_sign_in_at) via a security-definer RPC.
      </p>
    </div>
  );
}

export function AdminClient({ me, rocks, meetings, bulletins, directory, flags }: {
  me: Profile; rocks: Rock[]; meetings: Meeting[]; bulletins: Bulletin[]; directory: DirectoryUser[]; flags: FeatureFlag[];
}) {
  const [tab, setTab] = useState<Tab>("rocks");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
          <Settings size={22} className="text-bloom-500" /> Admin Settings
        </h1>
        <p className="text-sm text-navy-400">
          Administrator tools. Every action here is enforced by database row-level security, not just this screen.
        </p>
      </header>

      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-1.5 px-3.5 h-10 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors",
              tab === id
                ? "bg-navy-700 text-white border-navy-700"
                : "bg-white text-navy-600 border-navy-200 hover:border-navy-400"
            )}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <Card>
        <CardBody className="pt-5">
          {tab === "rocks" && <RockArchival rocks={rocks} />}
          {tab === "bulletins" && <BulletinManager bulletins={bulletins} />}
          {tab === "calendar" && <CalendarManager meetings={meetings} />}
          {tab === "users" && <UserDirectory directory={directory} meId={me.id} />}
          {tab === "features" && <FeatureToggles flags={flags} />}
        </CardBody>
      </Card>
    </div>
  );
}
