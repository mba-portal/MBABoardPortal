"use client";

import { useState, useTransition } from "react";
import { Compass, Pencil, EyeOff } from "lucide-react";
import { Button, Textarea } from "@/components/ui";
import { updateVisionSection } from "@/app/actions";
import { cn } from "@/lib/utils";

export interface VisionSection {
  key: string;
  title: string;
  content: string;
  position: number;
  col: "left" | "right";
  updated_at: string;
}

function SectionBlock({ s, isAdmin, accent, grow }: { s: VisionSection; isAdmin: boolean; accent?: boolean; grow?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(s.content);
  const [pending, start] = useTransition();

  return (
    <div className={cn("flex flex-col sm:flex-row rounded-2xl overflow-hidden border border-navy-100 bg-white shadow-sm", grow && "flex-1")}>
      <div className={cn(
        "sm:w-44 lg:w-56 shrink-0 flex items-center justify-center px-4 py-3 sm:py-6 text-center",
        accent ? "bg-gold-600" : "bg-navy-800"
      )}>
        <p className="font-bold text-white uppercase tracking-widest text-sm lg:text-base leading-snug">{s.title}</p>
      </div>
      <div className="flex-1 px-5 py-4 lg:px-7 lg:py-6 min-w-0">
        {editing ? (
          <div className="space-y-2">
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-[160px]" />
            <div className="flex gap-2">
              <Button size="sm" disabled={pending}
                onClick={() => start(async () => {
                  await updateVisionSection(s.key, draft);
                  setEditing(false);
                })}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setDraft(s.content); setEditing(false); }}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm lg:text-[15px] text-navy-700 leading-relaxed whitespace-pre-wrap">{s.content}</p>
            {isAdmin && (
              <button onClick={() => setEditing(true)}
                className="mt-2 text-xs font-semibold text-gold-700 hover:text-gold-800 inline-flex items-center gap-1">
                <Pencil size={11} /> Edit
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function MissionClient({ sections, isAdmin, featureEnabled }: {
  sections: VisionSection[];
  isAdmin: boolean;
  featureEnabled: boolean;
}) {
  const left = sections.filter((s) => s.col === "left").sort((a, b) => a.position - b.position);
  const right = sections.filter((s) => s.col === "right").sort((a, b) => a.position - b.position);

  return (
    <div className="space-y-5">
      <header className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo.png" alt="" className="inline-block w-14 h-14 object-contain mb-2" />
        <h1 className="font-display text-2xl font-bold text-navy-800 flex items-center justify-center gap-2">
          <Compass size={22} className="text-gold-600" /> Mission &amp; Values
        </h1>
        <p className="text-sm text-navy-400 mt-1">
          One page. Where the MacArthur Business Alliance is going, and how we get there together.
        </p>
        <div className="flex items-center gap-3 max-w-md mx-auto mt-3">
          <span className="flex-1 h-px bg-navy-200" />
          <span className="text-xs font-bold tracking-[0.35em] text-navy-500 uppercase">Vision</span>
          <span className="flex-1 h-px bg-navy-200" />
        </div>
      </header>

      {!featureEnabled && isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-sm text-amber-900 flex items-center gap-2">
          <EyeOff size={15} /> This page is currently hidden from members. Enable it in Admin → Features.
        </div>
      )}

      <div className="grid lg:grid-cols-[8fr_5fr] gap-4 items-stretch">
        <div className="flex flex-col gap-4">
          {left.map((s) => <SectionBlock key={s.key} s={s} isAdmin={isAdmin} />)}
        </div>
        <div className="flex flex-col gap-4">
          {right.map((s, i) => (
            <SectionBlock key={s.key} s={s} isAdmin={isAdmin} accent grow={i === 0} />
          ))}
        </div>
      </div>
    </div>
  );
}
