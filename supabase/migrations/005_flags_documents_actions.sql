-- Feature flags + Documents/board packets + Action items
create type public.action_status as enum ('open','in_progress','done');

-- ===== Feature flags =====
create table public.feature_flags (
  key text primary key,
  label text not null,
  description text not null default '',
  enabled boolean not null default true,
  built boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.feature_flags enable row level security;
create policy flags_select on public.feature_flags for select to authenticated using (true);
create policy flags_update_admin on public.feature_flags for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- only the enabled state may change; catalog rows are managed by migrations
create or replace function public.tg_protect_flags() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.key is distinct from old.key or new.built is distinct from old.built
     or new.label is distinct from old.label or new.description is distinct from old.description then
    raise exception 'Only the enabled state of a feature flag can be changed';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger protect_flags before update on public.feature_flags
  for each row execute function public.tg_protect_flags();
revoke execute on function public.tg_protect_flags() from public, anon, authenticated;

create or replace function public.feature_enabled(fkey text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled and built from public.feature_flags where key = fkey), false);
$$;
revoke execute on function public.feature_enabled(text) from public, anon;

-- widen the generic audit trigger so keyed tables (feature_flags) log their key
create or replace function public.tg_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text;
  rec jsonb;
begin
  select coalesce(nullif(full_name,''), email) into v_name
  from public.profiles where id = auth.uid();
  if TG_OP = 'DELETE' then rec := to_jsonb(old); else rec := to_jsonb(new); end if;
  insert into public.system_audit_logs(actor_id, actor_name, action, entity, entity_id, details)
  values (
    auth.uid(),
    coalesce(v_name, 'System'),
    lower(TG_OP),
    TG_TABLE_NAME,
    coalesce(rec->>'id', rec->>'key'),
    jsonb_strip_nulls(jsonb_build_object(
      'title', coalesce(rec->>'title', rec->>'label', rec->>'name'),
      'summary', left(coalesce(rec->>'description', rec->>'body', ''), 200),
      'status', coalesce(rec->>'status', case when rec ? 'enabled' then (case when (rec->>'enabled')::boolean then 'enabled' else 'disabled' end) end),
      'type', rec->>'type'
    ))
  );
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger audit_feature_flags after update on public.feature_flags
  for each row execute function public.tg_audit();

insert into public.feature_flags (key, label, description, enabled, built) values
  ('meetings',         'Meetings',                'Agendas, minutes, RSVP/attendance, and quorum tracking.', true,  true),
  ('motions',          'Motions & voting',        'Formal motions, votes, and resolutions inside meetings.', true,  true),
  ('calendar',         'Board calendar',          'Shared calendar of meetings, check-ins, and milestone dates.', true, true),
  ('bulletins',        'Bulletin board',          'Admin announcements pinned to the dashboard.', true, true),
  ('individual_rocks', 'Individual rocks',        'Members'' personal tactical rocks alongside core rocks.', true, true),
  ('documents',        'Documents & board packets', 'Secure file repository with per-meeting board packets.', true, true),
  ('action_items',     'Action items',            'Assigned follow-ups with due dates and status tracking.', true, true),
  ('coi',              'COI disclosures',         'Annual conflict-of-interest questionnaire and interest register.', false, false),
  ('committees',       'Committees & terms',      'Committee rosters and director term tracking.', false, false),
  ('governance_cycle', 'Governance cycle',        'Annual compliance calendar: filings, elections, policy reviews.', false, false),
  ('risk_register',    'Risk register',           'Key risks with owners, mitigations, and review dates.', false, false),
  ('surveys',          'Surveys & polls',         'Lightweight polls and sentiment checks outside formal voting.', false, false);

-- ===== Documents & board packets =====
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  folder text not null default 'General',
  storage_path text not null unique,
  size_bytes bigint not null default 0,
  mime_type text not null default '',
  meeting_id uuid references public.meetings(id) on delete set null,
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index idx_documents_meeting on public.documents(meeting_id);
create index idx_documents_folder on public.documents(folder);

alter table public.documents enable row level security;
create policy docs_select on public.documents for select to authenticated
  using (public.feature_enabled('documents') or public.is_admin());
create policy docs_insert on public.documents for insert to authenticated
  with check (uploaded_by = auth.uid() and (public.feature_enabled('documents') or public.is_admin()));
create policy docs_delete on public.documents for delete to authenticated
  using (public.is_admin() or uploaded_by = auth.uid());
create trigger audit_documents after insert or update or delete on public.documents
  for each row execute function public.tg_audit();

insert into storage.buckets (id, name, public)
values ('board-documents', 'board-documents', false)
on conflict (id) do nothing;

create policy "board_docs_read" on storage.objects for select to authenticated
  using (bucket_id = 'board-documents' and (public.feature_enabled('documents') or public.is_admin()));
create policy "board_docs_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'board-documents' and (public.feature_enabled('documents') or public.is_admin()));
create policy "board_docs_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'board-documents' and public.is_admin());

-- ===== Action items =====
create table public.action_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text not null default '',
  assignee_id uuid references public.profiles(id),
  due_date date,
  status public.action_status not null default 'open',
  meeting_id uuid references public.meetings(id) on delete set null,
  created_by uuid not null references public.profiles(id),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_actions_assignee on public.action_items(assignee_id, status);
create index idx_actions_due on public.action_items(due_date);

alter table public.action_items enable row level security;
create policy actions_select on public.action_items for select to authenticated
  using (public.feature_enabled('action_items') or public.is_admin());
create policy actions_insert on public.action_items for insert to authenticated
  with check (created_by = auth.uid() and (public.feature_enabled('action_items') or public.is_admin()));
create policy actions_update on public.action_items for update to authenticated
  using (created_by = auth.uid() or assignee_id = auth.uid() or public.is_admin())
  with check (created_by = auth.uid() or assignee_id = auth.uid() or public.is_admin());
create policy actions_delete on public.action_items for delete to authenticated
  using (public.is_admin() or created_by = auth.uid());
create trigger audit_action_items after insert or update or delete on public.action_items
  for each row execute function public.tg_audit();
