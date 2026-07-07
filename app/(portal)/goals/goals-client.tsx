"use client";

import { useState, useTransition } from "react";
import {
  Target, ChevronDown, ChevronUp, Plus, Flag, MessageSquare, Send, Crown,
} from "lucide-react";
import {
  Button, Card, CardBody, Badge, Input, Textarea, Select, Label,
  ROCK_STATUS_META, MILESTONE_STATUS_META,
} from "@/components/ui";
import {
  createRock, createMilestone, addMilestoneNote, updateRockStatus,
  updateMilestoneStatus, assignRockOwner,
} from "@/app/actions";
import { fmtDate, fmtStamp, displayName, cn } from "@/lib/utils";
import type { Rock, Milestone, Profile } from "@/lib/types";

function NoteThread({ milestone, meId }: { milestone: Milestone; meId: string }) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const notes = [...(milestone.milestone_notes ?? [])].sort(
    (a, b) => a.created_at.localeCompare(b.created_at)
  );
  return (
    <div className="mt-3 bg-navy-50 rounded-xl p-3">
      <p className="text-[11px] font-semibold text-navy-500 flex items-center gap-1 mb-2">
        <MessageSquare size={12} /> Notes thread · append-only, timestamped
      </p>
      <div className="space-y-2 max-h-56 overflow-y-auto">
        {notes.length === 0 && <p className="text-xs text-navy-400">No notes yet.</p>}
        {notes.map((n) => (
          <div key={n.id} className="bg-white rounded-lg px-3 py-2 border border-navy-100">
            <p className="text-[11px] font-semibold text-bloom-700">
              [{displayName(n.author)} — {fmtStamp(n.created_at)}]
            </p>
            <p className="text-sm text-navy-700 mt-0.5 whitespace-pre-wrap">{n.body}</p>
          </div>
        ))}
      </div>
      <form
        className="flex gap-2 mt-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) return;
          start(async () => {
            await addMilestoneNote(milestone.id, body);
            setBody("");
          });
        }}
      >
        <Input value={body} onChange={(e) => setBody(e.target.value)}
          placeholder="Add a note…" className="h-9 text-xs" />
        <Button size="sm" type="submit" disabled={pending || !body.trim()} aria-label="Post note">
          <Send size={14} />
        </Button>
      </form>
    </div>
  );
}

function MilestoneRow({ m, canEdit, meId }: { m: Milestone; canEdit: boolean; meId: string }) {
  const mayEdit = canEdit || m.owner_id === meId;
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const meta = MILESTONE_STATUS_META[m.status];
  return (
    <div className="border border-navy-100 rounded-xl p-3">
      <button className="w-full flex items-center justify-between gap-2 text-left" onClick={() => setOpen(!open)}>
        <div className="flex items-center gap-2 min-w-0">
          <Flag size={14} className="text-navy-300 shrink-0" />
          <span className={cn("text-sm text-navy-700 truncate", m.status === "done" && "line-through text-navy-400")}>
            {m.description}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge tone={meta.tone}>{meta.label}</Badge>
          <Badge tone="navy">{fmtDate(m.committed_date)}</Badge>
          {open ? <ChevronUp size={14} className="text-navy-400" /> : <ChevronDown size={14} className="text-navy-400" />}
        </div>
      </button>
      {open && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-navy-500">
            <span>Owner: <span className="font-semibold text-navy-700">{displayName(m.owner)}</span></span>
            <span>Committed: <span className="font-semibold text-navy-700">{fmtDate(m.committed_date)}</span></span>
            {mayEdit && (
              <Select
                className="h-8 w-auto text-xs"
                value={m.status}
                onChange={(e) => start(async () => { await updateMilestoneStatus(m.id, e.target.value); })}
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </Select>
            )}
          </div>
          <NoteThread milestone={m} meId={meId} />
        </div>
      )}
    </div>
  );
}

function RockCard({ rock, members, me }: { rock: Rock; members: Profile[]; me: Profile }) {
  const [open, setOpen] = useState(false);
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [pending, start] = useTransition();
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces
  const canEdit = isAdmin || rock.owner_id === me.id || (rock.type === "individual" && rock.created_by === me.id);
  const meta = ROCK_STATUS_META[rock.status];
  const milestones = [...(rock.milestones ?? [])].sort((a, b) =>
    a.committed_date.localeCompare(b.committed_date)
  );

  return (
    <Card>
      <CardBody className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {rock.type === "core" ? (
                <Badge tone="navy" className="bg-navy-700 text-white"><Crown size={11} /> Core Goal</Badge>
              ) : (
                <Badge tone="green">Individual</Badge>
              )}
              <Badge tone={meta.tone}>{meta.label}</Badge>
              {rock.quarter && <Badge tone="gray">{rock.quarter}</Badge>}
            </div>
            <h3 className="font-bold text-navy-800 mt-2">{rock.title}</h3>
            {rock.description && <p className="text-sm text-navy-500 mt-1">{rock.description}</p>}
          </div>
          <button onClick={() => setOpen(!open)} className="text-navy-400 hover:text-navy-600 p-1 shrink-0"
            aria-label={open ? "Collapse" : "Expand"}>
            {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-navy-400">Owner:</span>
            {canEdit && (isAdmin || rock.type === "individual") ? (
              <Select className="h-8 w-auto text-xs" value={rock.owner_id ?? ""}
                disabled={!isAdmin && rock.type === "core"}
                onChange={(e) => start(async () => { await assignRockOwner(rock.id, e.target.value); })}>
                {members.map((p) => (
                  <option key={p.id} value={p.id}>{displayName(p)}</option>
                ))}
              </Select>
            ) : (
              <span className="font-semibold text-navy-700">{displayName(rock.owner)}</span>
            )}
          </div>
          {canEdit && (
            <Select className="h-8 w-auto text-xs" value={rock.status}
              onChange={(e) => start(async () => { await updateRockStatus(rock.id, e.target.value); })}>
              <option value="on_track">On Track</option>
              <option value="off_track">Off Track</option>
              <option value="done">Done</option>
            </Select>
          )}
          <span className="text-navy-300">{milestones.length} milestone{milestones.length !== 1 && "s"}</span>
        </div>

        {open && (
          <div className="mt-4 space-y-2">
            {milestones.map((m) => (
              <MilestoneRow key={m.id} m={m} canEdit={canEdit} meId={me.id} />
            ))}
            {canEdit && !showMilestoneForm && (
              <Button variant="secondary" size="sm" onClick={() => setShowMilestoneForm(true)}>
                <Plus size={14} /> Add milestone
              </Button>
            )}
            {canEdit && showMilestoneForm && (
              <form
                className="border border-dashed border-navy-200 rounded-xl p-3 space-y-3"
                action={async (fd) => {
                  fd.set("rock_id", rock.id);
                  await createMilestone(fd);
                  setShowMilestoneForm(false);
                }}
              >
                <div>
                  <Label>Milestone description</Label>
                  <Input name="description" required placeholder="e.g. First partner MOU signed" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Committed date</Label>
                    <Input name="committed_date" type="date" required />
                  </div>
                  <div>
                    <Label>Owner</Label>
                    <Select name="owner_id" defaultValue={me.id}>
                      {members.map((p) => (
                        <option key={p.id} value={p.id}>{displayName(p)}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" type="submit" disabled={pending}>Save milestone</Button>
                  <Button size="sm" variant="ghost" type="button" onClick={() => setShowMilestoneForm(false)}>Cancel</Button>
                </div>
              </form>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function NewRockForm({ type, members, me, onDone }: {
  type: "core" | "individual"; members: Profile[]; me: Profile; onDone: () => void;
}) {
  const [pending, start] = useTransition();
  const now = new Date();
  const quarter = `${now.getFullYear()}-Q${Math.floor(now.getMonth() / 3) + 1}`;
  return (
    <Card className="border-bloom-300">
      <CardBody className="pt-4">
        <form
          className="space-y-3"
          action={(fd) => {
            fd.set("type", type);
            start(async () => {
              await createRock(fd);
              onDone();
            });
          }}
        >
          <div>
            <Label>Title</Label>
            <Input name="title" required placeholder={type === "core" ? "Quarterly core goal" : "My personal goal"} />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea name="description" placeholder="What does done look like?" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Quarter</Label>
              <Input name="quarter" defaultValue={quarter} />
            </div>
            <div>
              <Label>Owner</Label>
              {type === "core" ? (
                <Select name="owner_id" defaultValue={me.id}>
                  {members.map((p) => (
                    <option key={p.id} value={p.id}>{displayName(p)}</option>
                  ))}
                </Select>
              ) : (
                <Input value={displayName(me)} disabled title="Individual goals are self-assigned" />
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>{pending ? "Creating…" : "Create goal"}</Button>
            <Button type="button" size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

export function RocksClient({ rocks, members, me }: { rocks: Rock[]; members: Profile[]; me: Profile }) {
  const [newCore, setNewCore] = useState(false);
  const [newIndividual, setNewIndividual] = useState(false);
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces
  const core = rocks.filter((r) => r.type === "core");
  const individual = rocks.filter((r) => r.type === "individual");

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
            <Target size={22} className="text-bloom-500" /> Goals &amp; Initiatives
          </h1>
          <p className="text-sm text-navy-400">Quarterly priorities and the milestones that move them.</p>
        </div>
      </header>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-navy-700 flex items-center gap-2">
            <Crown size={16} className="text-navy-500" /> Quarterly Core Goals
            <Badge tone="gray">admin-managed</Badge>
          </h2>
          {isAdmin && !newCore && (
            <Button size="sm" onClick={() => setNewCore(true)}><Plus size={14} /> Core goal</Button>
          )}
        </div>
        {newCore && <NewRockForm type="core" members={members} me={me} onDone={() => setNewCore(false)} />}
        {core.length === 0 && !newCore && (
          <p className="text-sm text-navy-400">No core goals this quarter.</p>
        )}
        {core.map((r) => <RockCard key={r.id} rock={r} members={members} me={me} />)}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-navy-700">Individual Goals</h2>
          {!newIndividual && (
            <Button size="sm" variant="accent" onClick={() => setNewIndividual(true)}>
              <Plus size={14} /> My goal
            </Button>
          )}
        </div>
        {newIndividual && (
          <NewRockForm type="individual" members={members} me={me} onDone={() => setNewIndividual(false)} />
        )}
        {individual.length === 0 && !newIndividual && (
          <p className="text-sm text-navy-400">No individual goals yet — create your first.</p>
        )}
        {individual.map((r) => <RockCard key={r.id} rock={r} members={members} me={me} />)}
      </section>
    </div>
  );
}
