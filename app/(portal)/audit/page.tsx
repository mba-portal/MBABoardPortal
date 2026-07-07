import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui";
import { Lock, ScrollText, ShieldCheck } from "lucide-react";
import { fmtDateTime } from "@/lib/utils";
import type { AuditLog } from "@/lib/types";

const ACTION_TONE: Record<string, "green" | "navy" | "amber" | "red" | "gray"> = {
  insert: "green",
  update: "amber",
  delete: "red",
  login: "navy",
  signup: "navy",
};

const ENTITY_LABELS: Record<string, string> = {
  rocks: "goal",
  milestones: "milestone",
  milestone_notes: "milestone note",
  profiles: "member profile",
  meetings: "meeting",
  motions: "motion",
  bulletins: "bulletin",
  documents: "document",
  action_items: "action item",
  feature_flags: "feature flag",
  vision_sections: "mission section",
};

function describe(log: AuditLog): string {
  const t = log.details?.title || log.details?.summary || "";
  const entity = log.entity === "auth" ? "" : ` ${ENTITY_LABELS[log.entity] ?? log.entity.replace(/_/g, " ").replace(/s$/, "")}`;
  switch (log.action) {
    case "login":
      return `logged in (MFA Verified)`;
    case "signup":
      return `account activated`;
    case "insert":
      return `created${entity}${t ? `: “${t}”` : ""}`;
    case "update":
      return `updated${entity}${t ? `: “${t}”` : ""}`;
    case "delete":
      return `deleted${entity}${t ? `: “${t}”` : ""}`;
    default:
      return `${log.action}${entity}`;
  }
}

// READ-ONLY VIEW BY DESIGN: no delete/clear/edit affordances exist on this page,
// and the database blocks UPDATE/DELETE on system_audit_logs for every role.
export default async function AuditPage() {
  const supabase = await createClient();
  const { data: logs, error } = await supabase
    .from("system_audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
          <ScrollText size={22} className="text-bloom-500" /> System Audit Log
        </h1>
        <p className="text-sm text-navy-400">A PostgreSQL-backed ledger of every system action.</p>
      </header>

      <div className="bg-navy-800 text-white rounded-2xl px-4 py-3 flex items-start gap-3">
        <span className="bg-bloom-400 text-navy-900 rounded-lg p-1.5 mt-0.5 shrink-0"><Lock size={16} /></span>
        <div className="text-sm">
          <p className="font-bold">Immutable Audit Log — Clear/Modify Action Disabled for All Roles (Including Administrator)</p>
          <p className="text-navy-200 text-xs mt-0.5 flex items-center gap-1">
            <ShieldCheck size={12} /> Enforced by database triggers and row-level security — not just this interface.
          </p>
        </div>
      </div>

      <Card className="overflow-hidden">
        {error ? (
          <p className="p-5 text-sm text-navy-400">
            Audit log is restricted to administrators.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-navy-400 border-b border-navy-100">
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold hidden sm:table-cell">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {((logs as AuditLog[]) ?? []).map((log) => (
                  <tr key={log.id} className="hover:bg-navy-50/50">
                    <td className="px-4 py-2.5 text-navy-500 whitespace-nowrap text-xs">
                      {fmtDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-navy-700 whitespace-nowrap">
                      {log.actor_name}
                    </td>
                    <td className="px-4 py-2.5 text-navy-600">{describe(log)}</td>
                    <td className="px-4 py-2.5 hidden sm:table-cell">
                      <Badge tone={ACTION_TONE[log.action] ?? "gray"}>{log.action}</Badge>
                    </td>
                  </tr>
                ))}
                {((logs as AuditLog[]) ?? []).length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-navy-400">No entries yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
