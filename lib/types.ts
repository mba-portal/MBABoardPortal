export type UserRole = "admin" | "member";
export type RockType = "core" | "individual";
export type RockStatus = "on_track" | "off_track" | "done";
export type MilestoneStatus = "not_started" | "in_progress" | "done";
export type MeetingType = "board" | "committee";
export type RsvpStatus = "yes" | "no" | "tentative";
export type MotionStatus = "open" | "passed" | "failed" | "withdrawn";
export type VoteChoice = "for" | "against" | "abstain";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  active: boolean;
  created_at: string;
  board_position: string;
  phone: string;
  company: string;
  company_website: string;
  industry: string;
  preferred_contact: "email" | "phone" | "text";
  bio: string;
  avatar_path: string;
}

export interface Rock {
  id: string;
  title: string;
  description: string;
  type: RockType;
  status: RockStatus;
  quarter: string;
  owner_id: string | null;
  created_by: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
  owner?: Profile | null;
  milestones?: Milestone[];
}

export interface Milestone {
  id: string;
  rock_id: string;
  description: string;
  owner_id: string | null;
  committed_date: string;
  status: MilestoneStatus;
  created_by: string;
  created_at: string;
  owner?: Profile | null;
  milestone_notes?: MilestoneNote[];
}

export interface MilestoneNote {
  id: string;
  milestone_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: Profile | null;
}

export interface Meeting {
  id: string;
  title: string;
  type: MeetingType;
  starts_at: string;
  ends_at: string | null;
  location: string;
  description: string;
  minutes_finalized: boolean;
  created_by: string;
  created_at: string;
  agenda_items?: AgendaItem[];
  attendance?: Attendance[];
  motions?: Motion[];
}

export interface AgendaItem {
  id: string;
  meeting_id: string;
  position: number;
  title: string;
  time_minutes: number;
  presenter_id: string | null;
  minutes: string;
  created_at: string;
  presenter?: Profile | null;
}

export interface Attendance {
  meeting_id: string;
  member_id: string;
  rsvp: RsvpStatus | null;
  present: boolean | null;
  updated_at: string;
  member?: Profile | null;
}

export interface Motion {
  id: string;
  meeting_id: string | null;
  title: string;
  description: string;
  moved_by: string | null;
  seconded_by: string | null;
  status: MotionStatus;
  decided_at: string | null;
  created_by: string;
  created_at: string;
  votes?: Vote[];
}

export interface Vote {
  motion_id: string;
  member_id: string;
  choice: VoteChoice;
  cast_at: string;
  member?: Profile | null;
}

export interface Bulletin {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  author_id: string;
  created_at: string;
  author?: Profile | null;
}

export interface AuditLog {
  id: number;
  actor_id: string | null;
  actor_name: string;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, string>;
  created_at: string;
}

export interface DirectoryUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  active: boolean;
  last_sign_in_at: string | null;
  created_at: string;
}

export type CommitteeType = "operational" | "community" | "ad_hoc" | "event";
export type CommitteeStatus = "forming" | "active" | "inactive" | "dissolved";
export type CharterStatus = "draft" | "submitted" | "approved";
export type MeetingCadence = "weekly" | "biweekly" | "monthly" | "quarterly" | "as_needed";

export interface Committee {
  id: string;
  name: string;
  type: CommitteeType;
  status: CommitteeStatus;
  purpose: string;
  context: string;
  board_rep_id: string | null;
  exec_liaison: string;
  chair_name: string;
  chair_email: string;
  co_chair_name: string;
  co_chair_email: string;
  secretary_name: string;
  secretary_email: string;
  start_date: string | null;
  outcomes: string;
  scope_in: string;
  scope_out: string;
  authority: string;
  budget_threshold: number | null;
  annual_budget: number | null;
  revenue_target: number | null;
  objectives: string;
  meeting_frequency: MeetingCadence;
  meeting_duration: string;
  reporting_schedule: string;
  term_length: string;
  max_size: number | null;
  time_commitment: string;
  officer_prerequisite: string;
  public_events_target: number;
  charter_status: CharterStatus;
  charter_approved_by: string | null;
  charter_effective_date: string | null;
  created_by: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
  board_rep?: Profile | null;
  committee_members?: CommitteeMember[];
}

export interface CommitteeMember {
  id: string;
  committee_id: string;
  name: string;
  email: string;
  member_role: string;
  profile_id: string | null;
  created_at: string;
}
