-- TechBloom Board Portal — functions, triggers, RLS
-- SECURITY MODEL: all enforcement lives here. Client-side role checks are UI gating ONLY.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and active
  );
$$;

-- Generic audit trigger (SECURITY DEFINER bypasses audit-table RLS; nothing else can insert)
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
    rec->>'id',
    jsonb_strip_nulls(jsonb_build_object(
      'title', rec->>'title',
      'summary', left(coalesce(rec->>'description', rec->>'body', ''), 200),
      'status', rec->>'status',
      'type', rec->>'type'
    ))
  );
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger audit_rocks after insert or update or delete on public.rocks
  for each row execute function public.tg_audit();
create trigger audit_milestones after insert or update or delete on public.milestones
  for each row execute function public.tg_audit();
create trigger audit_milestone_notes after insert or update or delete on public.milestone_notes
  for each row execute function public.tg_audit();
create trigger audit_profiles after insert or update or delete on public.profiles
  for each row execute function public.tg_audit();
create trigger audit_meetings after insert or update or delete on public.meetings
  for each row execute function public.tg_audit();
create trigger audit_motions after insert or update or delete on public.motions
  for each row execute function public.tg_audit();
create trigger audit_bulletins after insert or update or delete on public.bulletins
  for each row execute function public.tg_audit();

-- Hard immutability: block UPDATE/DELETE on the ledger and on notes, for every role
create or replace function public.tg_block_mutation() returns trigger
language plpgsql as $$
begin
  raise exception '% on % is disabled for all roles (immutable record)', TG_OP, TG_TABLE_NAME;
end $$;

create trigger audit_immutable before update or delete on public.system_audit_logs
  for each row execute function public.tg_block_mutation();
create trigger notes_immutable before update or delete on public.milestone_notes
  for each row execute function public.tg_block_mutation();

revoke update, delete on public.system_audit_logs from authenticated, anon;
revoke update, delete on public.milestone_notes from authenticated, anon;
revoke insert on public.system_audit_logs from authenticated, anon;

-- Prevent role self-escalation (only admins may change roles/active)
create or replace function public.tg_protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.active is distinct from old.active)
     and not public.is_admin() then
    raise exception 'Only administrators can change roles or account status';
  end if;
  return new;
end $$;
create trigger protect_profile before update on public.profiles
  for each row execute function public.tg_protect_profile();

-- Invite-gated signup; founding admins seed demo data once (first admin to sign up)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_role public.user_role := 'member';
  v_invite record;
begin
  if lower(new.email) in ('jonathan@fullerhorizons.net', 'taylor@macarthurbusinessalliance.com') then
    v_role := 'admin';
  else
    select * into v_invite from public.board_invites where lower(email) = lower(new.email);
    if not found then
      raise exception 'Sign-up is restricted to invited board members.';
    end if;
    v_role := v_invite.role;
  end if;
  insert into public.profiles(id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''), v_role);
  if v_role = 'admin' and not exists (select 1 from public.rocks) then
    perform public.seed_demo_data(new.id);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Client calls this after a successful MFA verification
create or replace function public.log_login(mfa_verified boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  if auth.uid() is null then return; end if;
  select coalesce(nullif(full_name,''), email) into v_name
  from public.profiles where id = auth.uid();
  insert into public.system_audit_logs(actor_id, actor_name, action, entity, entity_id, details)
  values (auth.uid(), coalesce(v_name,'Unknown'), 'login', 'auth', auth.uid()::text,
          jsonb_build_object('mfa_verified', mfa_verified));
end $$;

-- Admin-only directory incl. last_sign_in_at from auth.users
create or replace function public.admin_list_users()
returns table(id uuid, email text, full_name text, role public.user_role, active boolean,
              last_sign_in_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;
  return query
    select p.id, p.email, p.full_name, p.role, p.active, u.last_sign_in_at, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at;
end $$;

-- ============ RLS ============
alter table public.profiles enable row level security;
alter table public.board_invites enable row level security;
alter table public.rocks enable row level security;
alter table public.milestones enable row level security;
alter table public.milestone_notes enable row level security;
alter table public.meetings enable row level security;
alter table public.agenda_items enable row level security;
alter table public.attendance enable row level security;
alter table public.motions enable row level security;
alter table public.votes enable row level security;
alter table public.bulletins enable row level security;
alter table public.system_audit_logs enable row level security;

-- profiles: board members see each other; self-update guarded by trigger above
create policy profiles_select on public.profiles for select to authenticated using (true);
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- invites: admin only
create policy invites_admin on public.board_invites for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- rocks: core = admin-managed; individual = self-owned by members
create policy rocks_select on public.rocks for select to authenticated
  using ((not archived) or public.is_admin());
create policy rocks_insert on public.rocks for insert to authenticated
  with check (
    public.is_admin()
    or (type = 'individual' and created_by = auth.uid() and owner_id = auth.uid())
  );
create policy rocks_update on public.rocks for update to authenticated
  using (public.is_admin() or (type = 'individual' and created_by = auth.uid()))
  with check (public.is_admin() or (type = 'individual' and created_by = auth.uid()));

-- milestones: rock owner/creator or admin
create policy milestones_select on public.milestones for select to authenticated using (true);
create policy milestones_write on public.milestones for insert to authenticated
  with check (
    public.is_admin() or exists (
      select 1 from public.rocks r
      where r.id = rock_id and (r.created_by = auth.uid() or r.owner_id = auth.uid())
    )
  );
create policy milestones_update on public.milestones for update to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.rocks r
      where r.id = rock_id and (r.created_by = auth.uid() or r.owner_id = auth.uid())
    )
  )
  with check (
    public.is_admin() or exists (
      select 1 from public.rocks r
      where r.id = rock_id and (r.created_by = auth.uid() or r.owner_id = auth.uid())
    )
  );

-- notes: append-only (no update/delete policies exist; also blocked by trigger + revoke)
create policy notes_select on public.milestone_notes for select to authenticated using (true);
create policy notes_insert on public.milestone_notes for insert to authenticated
  with check (author_id = auth.uid());

-- meetings & agenda: everyone reads, admins manage
create policy meetings_select on public.meetings for select to authenticated using (true);
create policy meetings_admin_ins on public.meetings for insert to authenticated with check (public.is_admin());
create policy meetings_admin_upd on public.meetings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy meetings_admin_del on public.meetings for delete to authenticated using (public.is_admin());
create policy agenda_select on public.agenda_items for select to authenticated using (true);
create policy agenda_admin_ins on public.agenda_items for insert to authenticated with check (public.is_admin());
create policy agenda_admin_upd on public.agenda_items for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy agenda_admin_del on public.agenda_items for delete to authenticated using (public.is_admin());

-- attendance: members manage their own RSVP; admins can mark anyone present
create policy attendance_select on public.attendance for select to authenticated using (true);
create policy attendance_insert on public.attendance for insert to authenticated
  with check (member_id = auth.uid() or public.is_admin());
create policy attendance_update on public.attendance for update to authenticated
  using (member_id = auth.uid() or public.is_admin())
  with check (member_id = auth.uid() or public.is_admin());

-- motions: any member may move a motion; only admins decide/close
create policy motions_select on public.motions for select to authenticated using (true);
create policy motions_insert on public.motions for insert to authenticated
  with check (created_by = auth.uid());
create policy motions_update_admin on public.motions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- votes: one member = own vote, only while the motion is open
create policy votes_select on public.votes for select to authenticated using (true);
create policy votes_insert on public.votes for insert to authenticated
  with check (
    member_id = auth.uid()
    and exists (select 1 from public.motions m where m.id = motion_id and m.status = 'open')
  );
create policy votes_update on public.votes for update to authenticated
  using (member_id = auth.uid())
  with check (
    member_id = auth.uid()
    and exists (select 1 from public.motions m where m.id = motion_id and m.status = 'open')
  );

-- bulletins: everyone reads, admins manage
create policy bulletins_select on public.bulletins for select to authenticated using (true);
create policy bulletins_admin_ins on public.bulletins for insert to authenticated with check (public.is_admin());
create policy bulletins_admin_upd on public.bulletins for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy bulletins_admin_del on public.bulletins for delete to authenticated using (public.is_admin());

-- audit ledger: admin read-only; INSERT only via SECURITY DEFINER; no update/delete policies
create policy audit_select_admin on public.system_audit_logs for select to authenticated
  using (public.is_admin());
