"use client";

import { useState, useTransition } from "react";
import {
  IdCard, Mail, Phone, MessageSquare, Globe, Building2, Pencil, EyeOff, UserRound,
} from "lucide-react";
import { Button, Card, CardBody, Badge, Input, Textarea, Select, Label } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { updateMyProfile } from "@/app/actions";
import { displayName } from "@/lib/utils";
import type { Profile } from "@/lib/types";

const CONTACT_META = {
  email: { label: "Prefers email", icon: Mail },
  phone: { label: "Prefers phone", icon: Phone },
  text: { label: "Prefers text", icon: MessageSquare },
};

function Avatar({ url, name }: { url?: string; name: string }) {
  return (
    <div className="w-20 h-20 rounded-full border-4 border-bloom-400 bg-navy-100 overflow-hidden shrink-0 flex items-center justify-center">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name} className="w-full h-full object-cover" />
      ) : (
        <UserRound size={34} className="text-navy-300" />
      )}
    </div>
  );
}

function MemberCard({ p, avatarUrl }: { p: Profile; avatarUrl?: string }) {
  const contact = CONTACT_META[p.preferred_contact] ?? CONTACT_META.email;
  const ContactIcon = contact.icon;
  const site = p.company_website
    ? p.company_website.startsWith("http") ? p.company_website : `https://${p.company_website}`
    : "";
  return (
    <Card>
      <CardBody className="pt-5">
        <div className="flex items-start gap-4">
          <Avatar url={avatarUrl} name={displayName(p)} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-navy-800">{displayName(p)}</h3>
              {p.role === "admin" && <Badge tone="navy">Admin</Badge>}
            </div>
            {p.board_position && <p className="text-sm font-semibold text-bloom-700">{p.board_position}</p>}
            {(p.company || p.industry) && (
              <p className="text-xs text-navy-500 mt-0.5 flex items-center gap-1">
                <Building2 size={12} className="shrink-0" />
                {p.company}{p.company && p.industry ? " · " : ""}{p.industry}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 space-y-1.5 text-sm">
          <a href={`mailto:${p.email}`} className="flex items-center gap-2 text-navy-600 hover:text-navy-900">
            <Mail size={14} className="text-navy-300 shrink-0" /> {p.email}
          </a>
          {p.phone && (
            <a href={`tel:${p.phone}`} className="flex items-center gap-2 text-navy-600 hover:text-navy-900">
              <Phone size={14} className="text-navy-300 shrink-0" /> {p.phone}
            </a>
          )}
          {site && (
            <a href={site} target="_blank" rel="noreferrer"
              className="flex items-center gap-2 text-navy-600 hover:text-navy-900">
              <Globe size={14} className="text-navy-300 shrink-0" />
              <span className="truncate">{p.company_website}</span>
            </a>
          )}
        </div>

        <div className="mt-3">
          <Badge tone="green"><ContactIcon size={11} /> {contact.label}</Badge>
        </div>

        {p.bio && <p className="text-sm text-navy-500 mt-3 leading-relaxed">{p.bio}</p>}
      </CardBody>
    </Card>
  );
}

function EditProfileForm({ me, onDone }: { me: Profile; onDone: () => void }) {
  const supabase = createClient();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarPath, setAvatarPath] = useState<string>("");

  async function handleAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError("Photo must be under 5 MB.");
    setUploading(true);
    setError(null);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${me.id}/avatar-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    setUploading(false);
    if (upErr) return setError(upErr.message);
    setAvatarPath(path);
  }

  return (
    <Card className="border-bloom-300">
      <CardBody className="pt-4">
        <form className="space-y-3"
          action={(fd) => {
            if (avatarPath) fd.set("avatar_path", avatarPath);
            start(async () => {
              const res = await updateMyProfile(fd);
              if (!res.ok) setError(res.error);
              else onDone();
            });
          }}>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <Label>Full name</Label>
              <Input name="full_name" defaultValue={me.full_name} required />
            </div>
            <div>
              <Label>Board position</Label>
              <Input name="board_position" defaultValue={me.board_position} placeholder="e.g. Treasurer, Marketing Chair" />
            </div>
            <div>
              <Label>Preferred phone</Label>
              <Input name="phone" type="tel" defaultValue={me.phone} placeholder="(555) 555-5555" />
            </div>
            <div>
              <Label>Preferred contact method</Label>
              <Select name="preferred_contact" defaultValue={me.preferred_contact}>
                <option value="email">Email</option>
                <option value="phone">Phone</option>
                <option value="text">Text</option>
              </Select>
            </div>
            <div>
              <Label>Company</Label>
              <Input name="company" defaultValue={me.company} />
            </div>
            <div>
              <Label>Company website</Label>
              <Input name="company_website" defaultValue={me.company_website} placeholder="example.com" />
            </div>
            <div className="md:col-span-2">
              <Label>Industry</Label>
              <Input name="industry" defaultValue={me.industry} placeholder="e.g. IT Services, Legal, Finance" />
            </div>
          </div>
          <div>
            <Label>Brief bio</Label>
            <Textarea name="bio" defaultValue={me.bio} placeholder="A few sentences about you and why you serve on this board." />
          </div>
          <div>
            <Label>Photo (shown in a circle — square images look best)</Label>
            <Input type="file" accept="image/*" onChange={handleAvatar}
              className="h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-navy-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-navy-700" />
            {uploading && <p className="text-xs text-navy-400 mt-1">Uploading…</p>}
            {avatarPath && <p className="text-xs text-bloom-700 mt-1">Photo uploaded — save to apply.</p>}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <Button size="sm" type="submit" disabled={pending || uploading}>Save profile</Button>
            <Button size="sm" variant="ghost" type="button" onClick={onDone}>Cancel</Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

export function DirectoryClient({ members, me, avatarUrls, featureEnabled }: {
  members: Profile[];
  me: Profile;
  avatarUrls: Record<string, string>;
  featureEnabled: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-800 flex items-center gap-2">
            <IdCard size={22} className="text-gold-600" /> Board Directory
          </h1>
          <p className="text-sm text-navy-400">Who&rsquo;s who on the MBA board.</p>
        </div>
        {!editing && (
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            <Pencil size={13} /> Edit my profile
          </Button>
        )}
      </header>

      {!featureEnabled && me.role === "admin" && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-sm text-amber-900 flex items-center gap-2">
          <EyeOff size={15} /> This module is currently hidden from members. Enable it in Admin → Features.
        </div>
      )}

      {editing && <EditProfileForm me={me} onDone={() => setEditing(false)} />}

      <div className="grid md:grid-cols-2 gap-4">
        {members.map((p) => (
          <MemberCard key={p.id} p={p} avatarUrl={avatarUrls[p.id]} />
        ))}
      </div>
    </div>
  );
}
