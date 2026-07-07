"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// All mutations run through the user's cookie session — Postgres RLS is the enforcement layer.

async function db() {
  return createClient();
}

function fail(error: { message: string } | null) {
  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, error: null };
}

// ---------- Rocks ----------
export async function createRock(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const type = formData.get("type") === "core" ? "core" : "individual";
  const ownerRaw = String(formData.get("owner_id") || "");
  const { error } = await supabase.from("rocks").insert({
    title: String(formData.get("title") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    type,
    quarter: String(formData.get("quarter") || "").trim(),
    owner_id: type === "individual" ? user.id : ownerRaw || user.id,
    created_by: user.id,
  });
  revalidatePath("/goals");
  return fail(error);
}

export async function updateRockStatus(rockId: string, status: string) {
  const supabase = await db();
  const { error } = await supabase
    .from("rocks")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", rockId);
  revalidatePath("/goals");
  return fail(error);
}

export async function assignRockOwner(rockId: string, ownerId: string) {
  const supabase = await db();
  const { error } = await supabase
    .from("rocks")
    .update({ owner_id: ownerId || null, updated_at: new Date().toISOString() })
    .eq("id", rockId);
  revalidatePath("/goals");
  return fail(error);
}

export async function setRockArchived(rockId: string, archived: boolean) {
  const supabase = await db();
  const { error } = await supabase
    .from("rocks")
    .update({ archived, updated_at: new Date().toISOString() })
    .eq("id", rockId);
  revalidatePath("/goals");
  revalidatePath("/admin");
  return fail(error);
}

// ---------- Milestones ----------
export async function createMilestone(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("milestones").insert({
    rock_id: String(formData.get("rock_id")),
    description: String(formData.get("description") || "").trim(),
    committed_date: String(formData.get("committed_date")),
    owner_id: String(formData.get("owner_id") || "") || user.id,
    created_by: user.id,
  });
  revalidatePath("/goals");
  return fail(error);
}

export async function updateMilestoneStatus(milestoneId: string, status: string) {
  const supabase = await db();
  const { error } = await supabase.from("milestones").update({ status }).eq("id", milestoneId);
  revalidatePath("/goals");
  return fail(error);
}

export async function addMilestoneNote(milestoneId: string, body: string) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("milestone_notes").insert({
    milestone_id: milestoneId,
    author_id: user.id,
    body: body.trim(),
  });
  revalidatePath("/goals");
  return fail(error);
}

// ---------- Meetings / calendar (admin per RLS) ----------
export async function createMeeting(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("meetings").insert({
    title: String(formData.get("title") || "").trim(),
    type: formData.get("type") === "committee" ? "committee" : "board",
    starts_at: new Date(String(formData.get("starts_at"))).toISOString(),
    location: String(formData.get("location") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    created_by: user.id,
  });
  revalidatePath("/meetings");
  revalidatePath("/calendar");
  revalidatePath("/admin");
  return fail(error);
}

export async function updateMeeting(meetingId: string, formData: FormData) {
  const supabase = await db();
  const { error } = await supabase
    .from("meetings")
    .update({
      title: String(formData.get("title") || "").trim(),
      type: formData.get("type") === "committee" ? "committee" : "board",
      starts_at: new Date(String(formData.get("starts_at"))).toISOString(),
      location: String(formData.get("location") || "").trim(),
      description: String(formData.get("description") || "").trim(),
    })
    .eq("id", meetingId);
  revalidatePath("/meetings");
  revalidatePath("/calendar");
  revalidatePath("/admin");
  return fail(error);
}

export async function deleteMeeting(meetingId: string) {
  const supabase = await db();
  const { error } = await supabase.from("meetings").delete().eq("id", meetingId);
  revalidatePath("/meetings");
  revalidatePath("/calendar");
  revalidatePath("/admin");
  return fail(error);
}

export async function addAgendaItem(meetingId: string, formData: FormData) {
  const supabase = await db();
  const { error } = await supabase.from("agenda_items").insert({
    meeting_id: meetingId,
    title: String(formData.get("title") || "").trim(),
    time_minutes: Number(formData.get("time_minutes") || 10),
    position: Number(formData.get("position") || 99),
    presenter_id: String(formData.get("presenter_id") || "") || null,
  });
  revalidatePath(`/meetings/${meetingId}`);
  return fail(error);
}

export async function saveAgendaMinutes(itemId: string, meetingId: string, minutes: string) {
  const supabase = await db();
  const { error } = await supabase.from("agenda_items").update({ minutes }).eq("id", itemId);
  revalidatePath(`/meetings/${meetingId}`);
  return fail(error);
}

export async function finalizeMinutes(meetingId: string, finalized: boolean) {
  const supabase = await db();
  const { error } = await supabase
    .from("meetings")
    .update({ minutes_finalized: finalized })
    .eq("id", meetingId);
  revalidatePath(`/meetings/${meetingId}`);
  return fail(error);
}

export async function setRsvp(meetingId: string, rsvp: "yes" | "no" | "tentative") {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("attendance").upsert({
    meeting_id: meetingId,
    member_id: user.id,
    rsvp,
    updated_at: new Date().toISOString(),
  });
  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/meetings");
  return fail(error);
}

export async function markPresent(meetingId: string, memberId: string, present: boolean) {
  const supabase = await db();
  const { error } = await supabase.from("attendance").upsert({
    meeting_id: meetingId,
    member_id: memberId,
    present,
    updated_at: new Date().toISOString(),
  });
  revalidatePath(`/meetings/${meetingId}`);
  return fail(error);
}

// ---------- Motions & votes ----------
export async function createMotion(meetingId: string | null, formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("motions").insert({
    meeting_id: meetingId,
    title: String(formData.get("title") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    moved_by: user.id,
    created_by: user.id,
  });
  if (meetingId) revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/meetings");
  return fail(error);
}

export async function castVote(motionId: string, choice: "for" | "against" | "abstain") {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("votes").upsert({
    motion_id: motionId,
    member_id: user.id,
    choice,
    cast_at: new Date().toISOString(),
  });
  revalidatePath("/meetings");
  return fail(error);
}

export async function closeMotion(motionId: string, status: "passed" | "failed" | "withdrawn") {
  const supabase = await db();
  const { error } = await supabase
    .from("motions")
    .update({ status, decided_at: new Date().toISOString() })
    .eq("id", motionId);
  revalidatePath("/meetings");
  return fail(error);
}

// ---------- Bulletins ----------
export async function createBulletin(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("bulletins").insert({
    title: String(formData.get("title") || "").trim(),
    body: String(formData.get("body") || "").trim(),
    pinned: formData.get("pinned") === "on",
    author_id: user.id,
  });
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return fail(error);
}

export async function deleteBulletin(id: string) {
  const supabase = await db();
  const { error } = await supabase.from("bulletins").delete().eq("id", id);
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return fail(error);
}

// ---------- Admin: invites & roles ----------
export async function inviteMember(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("board_invites").insert({
    email: String(formData.get("email") || "").trim().toLowerCase(),
    role: formData.get("role") === "admin" ? "admin" : "member",
    invited_by: user.id,
  });
  revalidatePath("/admin");
  return fail(error);
}

export async function setMemberRole(memberId: string, role: "admin" | "member") {
  const supabase = await db();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", memberId);
  revalidatePath("/admin");
  return fail(error);
}

// ---------- Feature flags (admin per RLS) ----------
export async function setFeatureFlag(key: string, enabled: boolean) {
  const supabase = await db();
  const { error } = await supabase.from("feature_flags").update({ enabled }).eq("key", key);
  revalidatePath("/", "layout");
  return fail(error);
}

// ---------- Documents ----------
export async function recordDocument(meta: {
  name: string;
  folder: string;
  storage_path: string;
  size_bytes: number;
  mime_type: string;
  meeting_id: string | null;
}) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.from("documents").insert({ ...meta, uploaded_by: user.id });
  revalidatePath("/documents");
  if (meta.meeting_id) revalidatePath(`/meetings/${meta.meeting_id}`);
  return fail(error);
}

export async function deleteDocument(id: string, storagePath: string) {
  const supabase = await db();
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (!error) {
    // storage delete is admin-only per bucket policy; ignore failure for non-admin uploader
    await supabase.storage.from("board-documents").remove([storagePath]);
  }
  revalidatePath("/documents");
  return fail(error);
}

// ---------- Action items ----------
export async function createActionItem(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const due = String(formData.get("due_date") || "");
  const meeting = String(formData.get("meeting_id") || "");
  const { error } = await supabase.from("action_items").insert({
    title: String(formData.get("title") || "").trim(),
    details: String(formData.get("details") || "").trim(),
    assignee_id: String(formData.get("assignee_id") || "") || user.id,
    due_date: due || null,
    meeting_id: meeting || null,
    created_by: user.id,
  });
  revalidatePath("/actions");
  revalidatePath("/dashboard");
  return fail(error);
}

export async function setActionStatus(id: string, status: "open" | "in_progress" | "done") {
  const supabase = await db();
  const { error } = await supabase
    .from("action_items")
    .update({ status, completed_at: status === "done" ? new Date().toISOString() : null })
    .eq("id", id);
  revalidatePath("/actions");
  revalidatePath("/dashboard");
  return fail(error);
}

export async function deleteActionItem(id: string) {
  const supabase = await db();
  const { error } = await supabase.from("action_items").delete().eq("id", id);
  revalidatePath("/actions");
  revalidatePath("/dashboard");
  return fail(error);
}

// ---------- Board directory (self-service profile; RLS restricts to own row) ----------
export async function updateMyProfile(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const pc = String(formData.get("preferred_contact") || "email");
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: String(formData.get("full_name") || "").trim(),
      board_position: String(formData.get("board_position") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      company: String(formData.get("company") || "").trim(),
      company_website: String(formData.get("company_website") || "").trim(),
      industry: String(formData.get("industry") || "").trim(),
      preferred_contact: ["email", "phone", "text"].includes(pc) ? pc : "email",
      bio: String(formData.get("bio") || "").trim(),
      ...(formData.get("avatar_path") ? { avatar_path: String(formData.get("avatar_path")) } : {}),
    })
    .eq("id", user.id);
  revalidatePath("/directory");
  return fail(error);
}

// ---------- Mission & Values (admin per RLS) ----------
export async function updateVisionSection(key: string, content: string) {
  const supabase = await db();
  const { error } = await supabase
    .from("vision_sections")
    .update({ content, updated_at: new Date().toISOString() })
    .eq("key", key);
  revalidatePath("/mission");
  return fail(error);
}

// ---------- Committees (admin creates; admin or board rep manages — enforced by RLS) ----------
function numOrNull(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s.replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : null;
}

function committeePayload(fd: FormData) {
  return {
    name: String(fd.get("name") || "").trim(),
    type: String(fd.get("type") || "community"),
    status: String(fd.get("status") || "forming"),
    purpose: String(fd.get("purpose") || "").trim(),
    context: String(fd.get("context") || "").trim(),
    board_rep_id: String(fd.get("board_rep_id") || "") || null,
    exec_liaison: String(fd.get("exec_liaison") || "").trim(),
    chair_name: String(fd.get("chair_name") || "").trim(),
    chair_email: String(fd.get("chair_email") || "").trim(),
    co_chair_name: String(fd.get("co_chair_name") || "").trim(),
    co_chair_email: String(fd.get("co_chair_email") || "").trim(),
    secretary_name: String(fd.get("secretary_name") || "").trim(),
    secretary_email: String(fd.get("secretary_email") || "").trim(),
    start_date: String(fd.get("start_date") || "") || null,
    outcomes: String(fd.get("outcomes") || "").trim(),
    scope_in: String(fd.get("scope_in") || "").trim(),
    scope_out: String(fd.get("scope_out") || "").trim(),
    authority: String(fd.get("authority") || "").trim(),
    budget_threshold: numOrNull(fd.get("budget_threshold")),
    annual_budget: numOrNull(fd.get("annual_budget")),
    revenue_target: numOrNull(fd.get("revenue_target")),
    objectives: String(fd.get("objectives") || "").trim(),
    meeting_frequency: String(fd.get("meeting_frequency") || "monthly"),
    meeting_duration: String(fd.get("meeting_duration") || "").trim(),
    reporting_schedule: String(fd.get("reporting_schedule") || "").trim(),
    term_length: String(fd.get("term_length") || "").trim(),
    max_size: numOrNull(fd.get("max_size")),
    time_commitment: String(fd.get("time_commitment") || "").trim(),
    officer_prerequisite: String(fd.get("officer_prerequisite") || "").trim(),
    public_events_target: Number(fd.get("public_events_target") || 1),
    updated_at: new Date().toISOString(),
  };
}

export async function createCommittee(formData: FormData) {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase
    .from("committees")
    .insert({ ...committeePayload(formData), created_by: user.id });
  revalidatePath("/committees");
  revalidatePath("/orgchart");
  return fail(error);
}

export async function updateCommittee(id: string, formData: FormData) {
  const supabase = await db();
  const { error } = await supabase.from("committees").update(committeePayload(formData)).eq("id", id);
  revalidatePath("/committees");
  revalidatePath("/orgchart");
  return fail(error);
}

export async function setCharterStatus(id: string, status: "draft" | "submitted" | "approved") {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("committees")
    .update({
      charter_status: status,
      charter_approved_by: status === "approved" ? user?.id : null,
      charter_effective_date: status === "approved" ? new Date().toISOString().slice(0, 10) : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  revalidatePath("/committees");
  return fail(error);
}

export async function setCommitteeArchived(id: string, archived: boolean) {
  const supabase = await db();
  const { error } = await supabase
    .from("committees")
    .update({ archived, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/committees");
  revalidatePath("/orgchart");
  return fail(error);
}

export async function addCommitteeMember(committeeId: string, formData: FormData) {
  const supabase = await db();
  const { error } = await supabase.from("committee_members").insert({
    committee_id: committeeId,
    name: String(formData.get("name") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    member_role: String(formData.get("member_role") || "Member").trim(),
  });
  revalidatePath("/committees");
  return fail(error);
}

export async function removeCommitteeMember(id: string) {
  const supabase = await db();
  const { error } = await supabase.from("committee_members").delete().eq("id", id);
  revalidatePath("/committees");
  return fail(error);
}
