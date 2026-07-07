-- TechBloom Board Portal — core schema
create extension if not exists pgcrypto;

create type public.user_role as enum ('admin','member');
create type public.rock_type as enum ('core','individual');
create type public.rock_status as enum ('on_track','off_track','done');
create type public.milestone_status as enum ('not_started','in_progress','done');
create type public.meeting_type as enum ('board','committee');
create type public.rsvp_status as enum ('yes','no','tentative');
create type public.motion_status as enum ('open','passed','failed','withdrawn');
create type public.vote_choice as enum ('for','against','abstain');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role public.user_role not null default 'member',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.board_invites (
  email text primary key,
  role public.user_role not null default 'member',
  invited_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.rocks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  type public.rock_type not null,
  status public.rock_status not null default 'on_track',
  quarter text not null default '',
  owner_id uuid references public.profiles(id),
  created_by uuid not null references public.profiles(id),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  rock_id uuid not null references public.rocks(id) on delete cascade,
  description text not null,
  owner_id uuid references public.profiles(id),
  committed_date date not null,
  status public.milestone_status not null default 'not_started',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Append-only collaborative notes thread
create table public.milestone_notes (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type public.meeting_type not null default 'board',
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text not null default '',
  description text not null default '',
  minutes_finalized boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.agenda_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  position int not null default 0,
  title text not null,
  time_minutes int not null default 10,
  presenter_id uuid references public.profiles(id),
  minutes text not null default '',
  created_at timestamptz not null default now()
);

create table public.attendance (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  rsvp public.rsvp_status,
  present boolean,
  updated_at timestamptz not null default now(),
  primary key (meeting_id, member_id)
);

create table public.motions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references public.meetings(id) on delete set null,
  title text not null,
  description text not null default '',
  moved_by uuid references public.profiles(id),
  seconded_by uuid references public.profiles(id),
  status public.motion_status not null default 'open',
  decided_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.votes (
  motion_id uuid not null references public.motions(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  choice public.vote_choice not null,
  cast_at timestamptz not null default now(),
  primary key (motion_id, member_id)
);

create table public.bulletins (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  pinned boolean not null default true,
  author_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Immutable ledger. INSERTs happen only through SECURITY DEFINER functions/triggers.
create table public.system_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_name text not null default 'System',
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_rocks_type on public.rocks(type, archived);
create index idx_milestones_rock on public.milestones(rock_id);
create index idx_milestones_date on public.milestones(committed_date);
create index idx_notes_milestone on public.milestone_notes(milestone_id, created_at);
create index idx_meetings_start on public.meetings(starts_at);
create index idx_agenda_meeting on public.agenda_items(meeting_id, position);
create index idx_audit_created on public.system_audit_logs(created_at desc);
