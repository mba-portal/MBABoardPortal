-- Applied live 2026-07-07 as `mba_committees_orgchart`.
-- Committees module (fields modeled on the Committee Charter Template and the
-- Operational/Community Standards & Policies documents) + Org Chart feature flag.
create type public.committee_type as enum ('operational','community','ad_hoc','event');
create type public.committee_status as enum ('forming','active','inactive','dissolved');
create type public.charter_status as enum ('draft','submitted','approved');
create type public.meeting_cadence as enum ('weekly','biweekly','monthly','quarterly','as_needed');

create table public.committees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type public.committee_type not null default 'community',
  status public.committee_status not null default 'forming',
  purpose text not null default '',
  context text not null default '',
  board_rep_id uuid references public.profiles(id),
  exec_liaison text not null default '',
  chair_name text not null default '',
  chair_email text not null default '',
  co_chair_name text not null default '',
  co_chair_email text not null default '',
  secretary_name text not null default '',
  secretary_email text not null default '',
  start_date date,
  outcomes text not null default '',
  scope_in text not null default '',
  scope_out text not null default '',
  authority text not null default '',
  budget_threshold numeric,
  annual_budget numeric,
  revenue_target numeric,
  objectives text not null default '',
  meeting_frequency public.meeting_cadence not null default 'monthly',
  meeting_duration text not null default '',
  reporting_schedule text not null default '',
  term_length text not null default '',
  max_size int,
  time_commitment text not null default '',
  officer_prerequisite text not null default '',
  public_events_target int not null default 1,
  charter_status public.charter_status not null default 'draft',
  charter_approved_by uuid references public.profiles(id),
  charter_effective_date date,
  created_by uuid not null references public.profiles(id),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.committee_members (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid not null references public.committees(id) on delete cascade,
  name text not null,
  email text not null default '',
  member_role text not null default 'Member',
  profile_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index idx_cmembers_committee on public.committee_members(committee_id);

alter table public.committees enable row level security;
alter table public.committee_members enable row level security;

create policy committees_select on public.committees for select to authenticated
  using ((public.feature_enabled('committees') or public.is_admin()) and ((not archived) or public.is_admin()));
create policy committees_insert on public.committees for insert to authenticated
  with check (public.is_admin());
create policy committees_update on public.committees for update to authenticated
  using (public.is_admin() or board_rep_id = auth.uid())
  with check (public.is_admin() or board_rep_id = auth.uid());
create policy committees_delete on public.committees for delete to authenticated
  using (public.is_admin());

create policy cmembers_select on public.committee_members for select to authenticated
  using (public.feature_enabled('committees') or public.is_admin());
create policy cmembers_write on public.committee_members for insert to authenticated
  with check (public.is_admin() or exists (
    select 1 from public.committees c where c.id = committee_id and c.board_rep_id = auth.uid()));
create policy cmembers_delete on public.committee_members for delete to authenticated
  using (public.is_admin() or exists (
    select 1 from public.committees c where c.id = committee_id and c.board_rep_id = auth.uid()));

create trigger audit_committees after insert or update or delete on public.committees
  for each row execute function public.tg_audit();

alter table public.feature_flags disable trigger protect_flags;
update public.feature_flags
  set label = 'Committees', built = true, enabled = true,
      description = 'Committee charters, officers, rosters, and charter approval workflow.'
  where key = 'committees';
insert into public.feature_flags (key, label, description, enabled, built) values
  ('org_chart', 'Org. Chart', 'Auto-generated organization chart: board members and their committees.', true, true);
alter table public.feature_flags enable trigger protect_flags;
