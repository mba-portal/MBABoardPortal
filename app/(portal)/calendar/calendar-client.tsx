"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardBody, Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

export type CalEvent = {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  kind: "board" | "committee" | "milestone";
  href: string;
  time: string;
};

const KIND_META = {
  board: { dot: "bg-navy-700", label: "Board Meeting", tone: "navy" as const },
  committee: { dot: "bg-bloom-500", label: "Committee Check-in", tone: "green" as const },
  milestone: { dot: "bg-amber-500", label: "Milestone Committed Date", tone: "amber" as const },
};

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function CalendarClient({ events }: { events: CalEvent[] }) {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<string>(ymd(today));

  const byDate = useMemo(() => {
    const m = new Map<string, CalEvent[]>();
    for (const e of events) {
      const list = m.get(e.date) ?? [];
      list.push(e);
      m.set(e.date, list);
    }
    return m;
  }, [events]);

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const out: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [cursor]);

  const selectedEvents = byDate.get(selected) ?? [];
  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
            <CalendarDays size={22} className="text-bloom-500" /> Board Calendar
          </h1>
          <p className="text-sm text-navy-400">Meetings, check-ins, and milestone committed dates.</p>
        </div>
      </header>

      <Card>
        <CardBody className="pt-4">
          <div className="flex items-center justify-between mb-3">
            <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              className="p-2.5 rounded-lg hover:bg-navy-50 text-navy-500" aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <p className="font-bold text-navy-800">{monthLabel}</p>
            <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              className="p-2.5 rounded-lg hover:bg-navy-50 text-navy-500" aria-label="Next month">
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-navy-300 uppercase mb-1">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i}>{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (!d) return <div key={i} />;
              const key = ymd(d);
              const dayEvents = byDate.get(key) ?? [];
              const isToday = key === ymd(today);
              const isSelected = key === selected;
              return (
                <button key={i} onClick={() => setSelected(key)}
                  className={cn(
                    "aspect-square min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-1 text-sm transition-colors",
                    isSelected ? "bg-navy-700 text-white" :
                    isToday ? "bg-bloom-100 text-navy-800 font-bold" : "hover:bg-navy-50 text-navy-700"
                  )}>
                  {d.getDate()}
                  {dayEvents.length > 0 && (
                    <span className="flex gap-0.5">
                      {dayEvents.slice(0, 3).map((e) => (
                        <span key={e.id} className={cn("w-1.5 h-1.5 rounded-full",
                          isSelected ? "bg-bloom-300" : KIND_META[e.kind].dot)} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 mt-4 text-[11px] text-navy-500">
            {Object.entries(KIND_META).map(([k, v]) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={cn("w-2 h-2 rounded-full", v.dot)} /> {v.label}
              </span>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="pt-4">
          <p className="font-bold text-navy-800 text-sm mb-2">
            {new Date(selected + "T00:00:00").toLocaleDateString("en-US", {
              weekday: "long", month: "long", day: "numeric",
            })}
          </p>
          <div className="space-y-2">
            {selectedEvents.length === 0 && <p className="text-sm text-navy-400">Nothing scheduled.</p>}
            {selectedEvents.map((e) => (
              <Link key={e.id} href={e.href}
                className="flex items-center justify-between gap-2 border border-navy-100 rounded-xl px-3 py-3 hover:bg-navy-50/60 min-h-[52px]">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-800 truncate">{e.title}</p>
                  {e.time && <p className="text-xs text-navy-400">{e.time}</p>}
                </div>
                <Badge tone={KIND_META[e.kind].tone}>{KIND_META[e.kind].label}</Badge>
              </Link>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
