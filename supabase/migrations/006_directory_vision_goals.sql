-- Applied live 2026-07-06: directory fields + avatars bucket, vision_sections (Mission & Values),
-- new flags (directory, mission_values), individual_rocks relabel, and goals/milestones RLS
-- updated to: viewable by all, modified by admins + the assigned board member.
-- Full SQL mirrored in the applied migration `mba_directory_vision_goals`
-- (see Supabase dashboard → Database → Migrations) — kept identical to the live schema.

-- Board directory fields
alter table public.profiles
  add column board_position text not null default '',
  add column phone text not null default '',
  add column company text not null default '',
  add column company_website text not null default '',
  add column industry text not null default '',
  add column preferred_contact text not null default 'email' check (preferred_contact in ('email','phone','text')),
  add column bio text not null default '',
  add column avatar_path text not null default '';

insert into storage.buckets (id, name, public) values ('avatars','avatars', false)
on conflict (id) do nothing;
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars');
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create table public.vision_sections (
  key text primary key,
  title text not null,
  content text not null default '',
  position int not null default 0,
  col text not null default 'left' check (col in ('left','right')),
  updated_at timestamptz not null default now()
);
alter table public.vision_sections enable row level security;
create policy vision_select on public.vision_sections for select to authenticated
  using (public.feature_enabled('mission_values') or public.is_admin());
create policy vision_update on public.vision_sections for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create trigger audit_vision after update on public.vision_sections
  for each row execute function public.tg_audit();

-- Seed rows from the MBA V/TO working draft. Edit content in-app as admin.
insert into public.vision_sections (key, title, content, position, col) values
  ('purpose', 'Core Focus',
   E'Purpose\nMBA exists to be the unifying voice for businesses and the greater MacArthur Hub, ensuring the region receives the recognition, advocacy, and strategic attention necessary to grow and thrive.\n\nNiche\nBuilding the relationships, visibility, and advocacy infrastructure needed to grow the MacArthur Hub as a vital economic engine for Long Island.',
   1, 'left'),
  ('values', 'Core Values — MBA C.A.R.E.S.',
   E'MBA C.A.R.E.S. about business, community, and the future of the MacArthur Hub. We take the work seriously without taking ourselves too seriously.\n\nCollaborate — we build bridges between business, government, nonprofits, and community.\nAdvocate — we inform first, establish credibility, and act with strategic precision.\nRecognize the Hub — we promote the MacArthur Hub as one of Long Island''s vital economic engines.\nEducate — we create polished, practical, engaging opportunities to learn, connect, and grow.\nShow Up — we lead with integrity, follow-through, and a willingness to contribute to something bigger than ourselves.',
   2, 'left'),
  ('process', 'The MBA Member Pathway',
   E'Join the Hub — become part of the MacArthur Hub business community.\nShow Up — attend, follow along, ask questions, and start learning the room.\nBuild Relationships — move beyond business cards to real member-to-member connections.\nEngage Locally — participate in events, committees, partnerships, and community-forward opportunities.\nGrow Together — gain visibility, referrals, trusted vendors, strategic partners, and business opportunities.\nRecognize the Hub — help elevate the MacArthur Hub as a vital economic engine for Long Island.',
   3, 'left'),
  ('marketing', 'Marketing Strategy',
   E'Target market: established small-to-medium businesses, larger regional employers, nonprofits, institutions, and professional organizations that do business in, serve, or want strategic access to the MacArthur Hub.\n\nThree Uniques\n1. MacArthur Hub Focus — built specifically to unite, elevate, and advocate for the Hub.\n2. People-First, Professional-Fun Networking — polished, high-value experiences over transactional networking.\n3. Connection + Advocacy + Visibility — the power is in the combination.',
   4, 'left'),
  ('throughline', 'Start with the Hub. Impact Long Island.',
   E'MBA is a place-based, relationship-driven, advocacy-focused business organization built around the MacArthur Hub. Networking, events, committees, and member benefits are delivery mechanisms; the larger purpose is recognition, advocacy, connection, and regional growth.',
   1, 'right'),
  ('target10', '10-Year Target — 2036',
   E'By 2036, MBA is the leading unifying voice and strategic partner behind the growth of the MacArthur Hub.\n\n1,000+ active members\n$750,000+ annual operating revenue\n12-member Board of Directors + 20–25 Advisors\n20 active committees / working groups\n2–3 major annual events netting $50,000+ each\nFormal strategic partnership with Long Island MacArthur Airport',
   2, 'right'),
  ('picture3', '3-Year Picture — End of 2029',
   E'A fully established organization: clear in identity, consistent in member value, credible in advocacy.\n\n600 active members\n$350,000 annual operating revenue with sustainable reserves\nMore mature Board (~13) + 15+ active Advisors\nFunctional member portal, living directory, and CRM/member systems',
   3, 'right'),
  ('plan1', '1-Year Plan — By July 2027',
   E'450 active members (paid, current, formally comped, sponsor-included, or board-approved)\n$150,000–$200,000 annual operating revenue\nSeparate tracking for operating revenue, event net revenue, and cash reserves\n\nGoals: strengthen member engagement & digital value, and increase net revenue across major events.',
   4, 'right')
on conflict (key) do nothing;

alter table public.feature_flags disable trigger protect_flags;
insert into public.feature_flags (key, label, description, enabled, built) values
  ('directory', 'Board directory', 'Member profiles with photo, position, contact details, and bio.', true, true),
  ('mission_values', 'Mission & values', 'One-page organizational vision: values, focus, targets, and outlook.', true, true);
update public.feature_flags
  set label = 'Individual goals',
      description = 'Members'' personal tactical goals alongside core goals.'
  where key = 'individual_rocks';
alter table public.feature_flags enable trigger protect_flags;

drop policy rocks_update on public.rocks;
create policy rocks_update on public.rocks for update to authenticated
  using (public.is_admin() or owner_id = auth.uid() or (type = 'individual' and created_by = auth.uid()))
  with check (public.is_admin() or owner_id = auth.uid() or (type = 'individual' and created_by = auth.uid()));

drop policy milestones_write on public.milestones;
create policy milestones_write on public.milestones for insert to authenticated
  with check (
    public.is_admin() or owner_id = auth.uid() or exists (
      select 1 from public.rocks r
      where r.id = rock_id and (r.owner_id = auth.uid() or r.created_by = auth.uid())
    )
  );

drop policy milestones_update on public.milestones;
create policy milestones_update on public.milestones for update to authenticated
  using (
    public.is_admin() or owner_id = auth.uid() or exists (
      select 1 from public.rocks r
      where r.id = rock_id and (r.owner_id = auth.uid() or r.created_by = auth.uid())
    )
  )
  with check (
    public.is_admin() or owner_id = auth.uid() or exists (
      select 1 from public.rocks r
      where r.id = rock_id and (r.owner_id = auth.uid() or r.created_by = auth.uid())
    )
  );
