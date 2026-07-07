"use client";

import { useState, useTransition } from "react";
import { ClipboardList, Plus, Trash2, EyeOff, AlertTriangle } from "lucide-react";
import { Button, Card, CardBody, Badge, Input, Textarea, Select, Label } from "@/components/ui";
import { createActionItem, setActionStatus, deleteActionItem } from "@/app/actions";
import { fmtDate, displayName, cn } from "@/lib/utils";
import type { Profile, Meeting } from "@/lib/types";

export interface ActionItemRow {
  id: string;
  title: string;
  details: string;
  assignee_id: string | null;
  due_date: string | null;
  status: "open" | "in_progress" | "done";
  meeting_id: string | null;
  created_by: string;
  completed_at: string | null;
  created_at: string;
  assignee?: Profile | null;
}

const STATUS_META = {
  open: { label: "Open", tone: "gray" as const },
  in_progress: { label: "In Progress", tone: "amber" as const },
  done: { label: "Done", tone: "green" as const },
};

function isOverdue(item: ActionItemRow) {
  return item.status !== "done" && !!item.due_date && item.due_date < new Date().toISOString().slice(0, 10);
}

function ItemRow({ item, me }: { item: ActionItemRow; me: Profile }) {
  const [, start] = useTransition();
  const canEdit = me.role === "admin" || item.created_by === me.id || item.assignee_id === me.id;
  const overdue = isOverdue(item);

  return (
    <div className={cn("px-4 py-3 flex items-center justify-between gap-3", item.status === "done" && "opacity-60")}>
      <div className="min-w-0">
        <p className={cn("text-sm font-semibold text-navy-800 truncate", item.status === "done" && "line-through")}>
          {item.title}
        </p>
        <p className="text-[11px] text-navy-400 flex items-center gap-1.5 flex-wrap mt-0.5">
          {displayName(item.assignee)}
          {item.due_date && (
            <span className={cn("inline-flex items-center gap-0.5", overdue && "text-red-600 font-semibold")}>
              {overdue && <AlertTriangle size={11} />} due {fmtDate(item.due_date)}
            </span>
          )}
        </p>
        {item.details && <p className="text-xs text-navy-500 mt-0.5 line-clamp-2">{item.details}</p>}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {canEdit ? (
          <Select
            className="h-9 w-auto text-xs"
            value={item.status}
            onChange={(e) => start(async () => {
              await setActionStatus(item.id, e.target.value as "open" | "in_progress" | "done");
            })}
          >
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </Select>
        ) : (
          <Badge tone={STATUS_META[item.status].tone}>{STATUS_META[item.status].label}</Badge>
        )}
        {(me.role === "admin" || item.created_by === me.id) && (
          <Button size="sm" variant="ghost" aria-label="Delete action item"
            onClick={() => start(async () => { await deleteActionItem(item.id); })}>
            <Trash2 size={14} className="text-red-500" />
          </Button>
        )}
      </div>
    </div>
  );
}

export function ActionsClient({ items, members, meetings, me, featureEnabled }: {
  items: ActionItemRow[];
  members: Profile[];
  meetings: Meeting[];
  me: Profile;
  featureEnabled: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const open = items.filter((i) => i.status !== "done");
  const mine = open.filter((i) => i.assignee_id === me.id);
  const others = open.filter((i) => i.assignee_id !== me.id);
  const done = items.filter((i) => i.status === "done");
  const [showDone, setShowDone] = useState(false);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
            <ClipboardList size={22} className="text-bloom-500" /> Action Items
          </h1>
          <p className="text-sm text-navy-400">Follow-ups and commitments between meetings.</p>
        </div>
        {!adding && <Button size="sm" onClick={() => setAdding(true)}><Plus size={14} /> New action</Button>}
      </header>

      {!featureEnabled && me.role === "admin" && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-sm text-amber-900 flex items-center gap-2">
          <EyeOff size={15} /> This module is currently hidden from members. Enable it in Admin → Features.
        </div>
      )}

      {adding && (
        <Card className="border-bloom-300">
          <CardBody className="pt-4">
            <form className="space-y-3"
              action={(fd) => start(async () => { await createActionItem(fd); setAdding(false); })}>
              <div>
                <Label>What needs to happen?</Label>
                <Input name="title" required placeholder="e.g. Send revised budget to the board" />
              </div>
              <div>
                <Label>Details</Label>
                <Textarea name="details" placeholder="Optional context…" />
              </div>
              <div className="grid md:grid-cols-3 gap-3">
                <div>
                  <Label>Assignee</Label>
                  <Select name="assignee_id" defaultValue={me.id}>
                    {members.map((p) => <option key={p.id} value={p.id}>{displayName(p)}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Due date</Label>
                  <Input name="due_date" type="date" />
                </div>
                <div>
                  <Label>From meeting</Label>
                  <Select name="meeting_id" defaultValue="">
                    <option value="">—</option>
                    {meetings.map((m) => (
                      <option key={m.id} value={m.id}>{m.title} · {fmtDate(m.starts_at)}</option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" type="submit" disabled={pending}>Create</Button>
                <Button size="sm" variant="ghost" type="button" onClick={() => setAdding(false)}>Cancel</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      <section>
        <h2 className="font-bold text-navy-700 mb-2">Mine ({mine.length})</h2>
        <Card className="divide-y divide-navy-50 overflow-hidden">
          {mine.map((i) => <ItemRow key={i.id} item={i} me={me} />)}
          {mine.length === 0 && <p className="p-4 text-sm text-navy-400">Nothing assigned to you. Enjoy it.</p>}
        </Card>
      </section>

      <section>
        <h2 className="font-bold text-navy-700 mb-2">Everyone else ({others.length})</h2>
        <Card className="divide-y divide-navy-50 overflow-hidden">
          {others.map((i) => <ItemRow key={i.id} item={i} me={me} />)}
          {others.length === 0 && <p className="p-4 text-sm text-navy-400">No open items.</p>}
        </Card>
      </section>

      <section>
        <button className="text-xs font-semibold text-navy-500 hover:text-navy-700"
          onClick={() => setShowDone(!showDone)}>
          {showDone ? "Hide" : "Show"} completed ({done.length})
        </button>
        {showDone && (
          <Card className="divide-y divide-navy-50 overflow-hidden mt-2">
            {done.map((i) => <ItemRow key={i.id} item={i} me={me} />)}
            {done.length === 0 && <p className="p-4 text-sm text-navy-400">Nothing completed yet.</p>}
          </Card>
        )}
      </section>
    </div>
  );
}
