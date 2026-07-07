"use client";

import { useMemo, useState, useTransition } from "react";
import { FolderOpen, Upload, Download, Trash2, FileText, EyeOff } from "lucide-react";
import { Button, Card, CardBody, Badge, Input, Select, Label } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { recordDocument, deleteDocument } from "@/app/actions";
import { fmtDate, displayName, cn } from "@/lib/utils";
import type { Profile, Meeting } from "@/lib/types";

export interface DocumentRow {
  id: string;
  name: string;
  folder: string;
  storage_path: string;
  size_bytes: number;
  mime_type: string;
  meeting_id: string | null;
  uploaded_by: string;
  created_at: string;
  uploader?: Profile | null;
}

export const FOLDERS = [
  "Bylaws & Policies",
  "Board Packets",
  "Financials",
  "Minutes & Records",
  "General",
];

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DocumentsClient({ docs, meetings, me, featureEnabled }: {
  docs: DocumentRow[];
  meetings: Meeting[];
  me: Profile;
  featureEnabled: boolean;
}) {
  const supabase = createClient();
  const [folder, setFolder] = useState<string>("All");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const isAdmin = me.role === "admin"; // UI gating only — RLS enforces

  const filtered = useMemo(
    () => (folder === "All" ? docs : docs.filter((d) => d.folder === folder)),
    [docs, folder]
  );

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file") as File | null;
    if (!file || file.size === 0) return setError("Choose a file first.");
    if (file.size > 25 * 1024 * 1024) return setError("Max file size is 25 MB.");
    setUploading(true);
    const cleanName = file.name.replace(/[^\w.\- ]+/g, "_");
    const path = `${crypto.randomUUID()}/${cleanName}`;
    const { error: upErr } = await supabase.storage.from("board-documents").upload(path, file);
    if (upErr) {
      setUploading(false);
      return setError(upErr.message);
    }
    const res = await recordDocument({
      name: cleanName,
      folder: String(fd.get("folder") || "General"),
      storage_path: path,
      size_bytes: file.size,
      mime_type: file.type,
      meeting_id: String(fd.get("meeting_id") || "") || null,
    });
    setUploading(false);
    if (!res.ok) return setError(res.error);
    form.reset();
  }

  async function download(doc: DocumentRow) {
    const { data, error } = await supabase.storage
      .from("board-documents")
      .createSignedUrl(doc.storage_path, 120);
    if (error || !data?.signedUrl) return setError("Could not create download link.");
    window.open(data.signedUrl, "_blank");
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-navy-800 flex items-center gap-2">
          <FolderOpen size={22} className="text-bloom-500" /> Documents
        </h1>
        <p className="text-sm text-navy-400">Bylaws, policies, financials, and board packets — in one secure place.</p>
      </header>

      {!featureEnabled && isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-sm text-amber-900 flex items-center gap-2">
          <EyeOff size={15} /> This module is currently hidden from members. Enable it in Admin → Features.
        </div>
      )}

      <Card>
        <CardBody className="pt-4">
          <form onSubmit={handleUpload} className="grid md:grid-cols-[1fr_auto_auto_auto] gap-3 items-end">
            <div>
              <Label>File (max 25 MB)</Label>
              <Input name="file" type="file" required className="h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-navy-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-navy-700" />
            </div>
            <div>
              <Label>Folder</Label>
              <Select name="folder" defaultValue="General">
                {FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
              </Select>
            </div>
            <div>
              <Label>Attach to meeting (packet)</Label>
              <Select name="meeting_id" defaultValue="">
                <option value="">—</option>
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>{m.title} · {fmtDate(m.starts_at)}</option>
                ))}
              </Select>
            </div>
            <Button type="submit" disabled={uploading}>
              <Upload size={15} /> {uploading ? "Uploading…" : "Upload"}
            </Button>
          </form>
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
        </CardBody>
      </Card>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {["All", ...FOLDERS].map((f) => (
          <button key={f} onClick={() => setFolder(f)}
            className={cn(
              "px-3.5 h-9 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors",
              folder === f ? "bg-navy-700 text-white border-navy-700" : "bg-white text-navy-600 border-navy-200 hover:border-navy-400"
            )}>
            {f}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="divide-y divide-navy-50">
          {filtered.length === 0 && (
            <p className="p-5 text-sm text-navy-400 text-center">No documents{folder !== "All" ? ` in ${folder}` : ""} yet.</p>
          )}
          {filtered.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 min-h-[56px]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="bg-navy-50 text-navy-500 rounded-lg p-2 shrink-0"><FileText size={16} /></span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-800 truncate">{d.name}</p>
                  <p className="text-[11px] text-navy-400">
                    {d.folder} · {fmtSize(d.size_bytes)} · {displayName(d.uploader)} · {fmtDate(d.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {d.meeting_id && <Badge tone="green">packet</Badge>}
                <Button size="sm" variant="secondary" onClick={() => download(d)} aria-label={`Download ${d.name}`}>
                  <Download size={14} />
                </Button>
                {(isAdmin || d.uploaded_by === me.id) && (
                  <Button size="sm" variant="ghost" aria-label={`Delete ${d.name}`}
                    onClick={() => start(async () => { await deleteDocument(d.id, d.storage_path); })}>
                    <Trash2 size={14} className="text-red-500" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
