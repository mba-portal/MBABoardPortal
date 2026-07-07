"use client";

import { useTransition } from "react";
import { Badge, SectionTitle } from "@/components/ui";
import { setFeatureFlag } from "@/app/actions";
import { cn } from "@/lib/utils";
import type { FeatureFlag } from "@/lib/flags";

export function FeatureToggles({ flags }: { flags: FeatureFlag[] }) {
  const [pending, start] = useTransition();
  const built = flags.filter((f) => f.built);
  const planned = flags.filter((f) => !f.built);

  const Row = ({ f }: { f: FeatureFlag }) => (
    <div className="py-3 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy-800 flex items-center gap-2">
          {f.label}
          {!f.built && <Badge tone="violet">Planned</Badge>}
        </p>
        <p className="text-xs text-navy-500 mt-0.5">{f.description}</p>
      </div>
      <button
        role="switch"
        aria-checked={f.enabled && f.built}
        disabled={!f.built || pending}
        onClick={() => start(async () => { await setFeatureFlag(f.key, !f.enabled); })}
        className={cn(
          "relative w-12 h-7 rounded-full transition-colors shrink-0",
          !f.built ? "bg-navy-100 cursor-not-allowed" : f.enabled ? "bg-bloom-500" : "bg-navy-200"
        )}
        title={!f.built ? "Coming in a future update" : f.enabled ? "Visible to the board — click to hide" : "Hidden from the board — click to show"}
      >
        <span
          className={cn(
            "absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-all",
            f.enabled && f.built ? "left-[22px]" : "left-0.5"
          )}
        />
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-navy-400 mb-1">
          Toggles control what board members can see. Data is never deleted when a feature is hidden —
          it stays in the database and reappears when re-enabled. Admins always see every built module
          (marked “off” in the sidebar when hidden). Visibility is enforced by database row-level
          security, not just this screen, and every toggle is recorded in the audit log.
        </p>
        <SectionTitle className="text-sm">Available features</SectionTitle>
        <div className="divide-y divide-navy-50">
          {built.map((f) => <Row key={f.key} f={f} />)}
        </div>
      </div>
      <div>
        <SectionTitle className="text-sm">Planned</SectionTitle>
        <p className="text-xs text-navy-400 mb-1">On the roadmap from the board-software feature matrix — not built yet.</p>
        <div className="divide-y divide-navy-50">
          {planned.map((f) => <Row key={f.key} f={f} />)}
        </div>
      </div>
    </div>
  );
}
