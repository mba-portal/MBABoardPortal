-- Demo data, seeded automatically when the first admin account is created.
-- Content reflects the MacArthur Business Alliance (MBA) V/TO working draft and
-- the board's current-quarter priorities.
create or replace function public.seed_demo_data(admin_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  r1 uuid; r2 uuid; r3 uuid;
  m1 uuid; m2 uuid; m3 uuid;
  mt1 uuid; mt2 uuid;
  c1 uuid; c2 uuid; c3 uuid; c4 uuid; c5 uuid; c6 uuid; c7 uuid; c8 uuid; c9 uuid;
  q text := to_char(now(), 'YYYY') || '-Q' || to_char(now(), 'Q');
begin
  insert into public.rocks(title, description, type, status, quarter, owner_id, created_by)
  values ('Launch the member portal & living directory',
          'Stand up the MBA member portal, an improved living directory, clearer member benefits, stronger onboarding, and increased autopay adoption.',
          'core', 'on_track', q, admin_id, admin_id)
  returning id into r1;

  insert into public.rocks(title, description, type, status, quarter, owner_id, created_by)
  values ('Increase net revenue across major events',
          'Grow net revenue from HangarFest and the FY2026 event slate; lock sponsorship targets and reduce reliance on in-kind commitments.',
          'core', 'off_track', q, admin_id, admin_id)
  returning id into r2;

  insert into public.rocks(title, description, type, status, quarter, owner_id, created_by)
  values ('Build the premium membership data backend',
          'Personal rock: turn the cleaned member data and the "dream data" outline into a premium backend system for Membership and the MBA.',
          'individual', 'on_track', q, admin_id, admin_id)
  returning id into r3;

  insert into public.milestones(rock_id, description, owner_id, committed_date, status, created_by)
  values (r1, 'Ship the living directory to the board for review', admin_id, (now() + interval '14 days')::date, 'in_progress', admin_id)
  returning id into m1;
  insert into public.milestones(rock_id, description, owner_id, committed_date, status, created_by)
  values (r1, 'Turn on member autopay + onboarding welcome flow', admin_id, (now() + interval '45 days')::date, 'not_started', admin_id)
  returning id into m2;
  insert into public.milestones(rock_id, description, owner_id, committed_date, status, created_by)
  values (r2, 'Confirm HangarFest 2026 sponsorship targets', admin_id, (now() + interval '21 days')::date, 'in_progress', admin_id)
  returning id into m3;

  insert into public.milestone_notes(milestone_id, author_id, body)
  values (m1, admin_id, 'Kickoff — directory data cleaned; premium backend outline drafted with Taylor.'),
         (m3, admin_id, 'Sponsorship pipeline still has ~44 prospects outstanding; confirming committed vs in-kind.');

  insert into public.meetings(title, type, starts_at, ends_at, location, description, created_by)
  values ('Board of Directors Meeting', 'board',
          date_trunc('day', now() + interval '21 days') + interval '16 hours',
          date_trunc('day', now() + interval '21 days') + interval '18 hours',
          'MacArthur Hub / Zoom', 'Quarterly review: Rocks, membership & renewals, HangarFest, and the FY2026 budget.', admin_id)
  returning id into mt1;

  insert into public.meetings(title, type, starts_at, location, description, created_by)
  values ('Membership Committee Working Session', 'committee',
          date_trunc('day', now() + interval '7 days') + interval '13 hours',
          'Zoom', 'Member data cleanup, onboarding welcome email, and premium backend planning.', admin_id)
  returning id into mt2;

  insert into public.agenda_items(meeting_id, position, title, time_minutes, presenter_id)
  values (mt1, 1, 'Call to order & attendance', 5, admin_id),
         (mt1, 2, 'Core Rocks status review', 20, admin_id),
         (mt1, 3, 'Membership & renewals update', 15, admin_id),
         (mt1, 4, 'HangarFest 2026 sponsorship', 15, null),
         (mt1, 5, 'FY2026 budget motion', 10, admin_id),
         (mt1, 6, 'Open floor', 10, null);

  insert into public.motions(meeting_id, title, description, moved_by, status, created_by)
  values (mt1, 'Adopt MBA C.A.R.E.S. as the organization-wide Core Values framework',
          'Confirm MBA C.A.R.E.S. (Collaborate, Advocate, Recognize the Hub, Educate, Show Up) as the MBA Core Values framework, presented as a refinement of existing values language.',
          admin_id, 'open', admin_id);

  insert into public.bulletins(title, body, pinned, author_id)
  values ('Welcome to the MBA Board Portal',
          'Start with the Hub. Impact Long Island. This is our new home for Rocks, milestones, meetings, motions, and the shared board calendar. Please enroll MFA on first login and RSVP to the next Board of Directors meeting.',
          true, admin_id);

  -- MBA committees + rosters (from the public MBA team page, accessed 2026-07-07)

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Membership','operational'::public.committee_type,'active'::public.committee_status,'Grow and retain MBA membership; own member onboarding, renewals, and the overall member experience.','Taylor Scibilia','Evan Mannello','Michael Corsello','Yesenia Gonzaga','submitted'::public.charter_status,admin_id) returning id into c1;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c1,'Evan Mannello','','Chair'),
    (c1,'Yesenia Gonzaga','','Secretary'),
    (c1,'Michael Corsello','','Co-Chair'),
    (c1,'Pedro Lantigua','','Member'),
    (c1,'Jonathan Fuller','','Member'),
    (c1,'Connor Robertson','','Member'),
    (c1,'Taylor Scibilia','','Overseeing Officer');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Marketing','operational'::public.committee_type,'active'::public.committee_status,'Own the MBA brand, website, social media, and communications across events and advocacy.','Taylor Scibilia','Brian McAuliff','','','submitted'::public.charter_status,admin_id) returning id into c2;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c2,'Brian McAuliff','','Chair'),
    (c2,'Danielle Nicholas','','Web & Design Lead'),
    (c2,'Juliet Accomando','','Social Media Manager'),
    (c2,'Tony Simas','','Member'),
    (c2,'Bill Wasserberger','','Member'),
    (c2,'Taylor Scibilia','','Overseeing Officer');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Finance','operational'::public.committee_type,'active'::public.committee_status,'Steward MBA finances: budget, financial reporting, and internal controls.','Taylor Scibilia','','','','submitted'::public.charter_status,admin_id) returning id into c3;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c3,'Maureen Mennella','','Treasurer; Overseeing Board Member'),
    (c3,'Chris Lowenberg, CPA','','CPA'),
    (c3,'Nemahun Vincent','','Member'),
    (c3,'Matthew Heeter','','Member'),
    (c3,'Taylor Scibilia','','Member');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Economic Impact Study','ad_hoc'::public.committee_type,'active'::public.committee_status,'Advance the MacArthur Hub Economic Impact Study and the advocacy roadmap it supports.','Taylor Scibilia','','','','draft'::public.charter_status,admin_id) returning id into c4;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c4,'Andrew Saggese','','Overseeing Board Member'),
    (c4,'Catherine Fee','','Member'),
    (c4,'Jeff Stern','','Member'),
    (c4,'Andrew Garbarino','','Member'),
    (c4,'Brad Hemingway','','Member'),
    (c4,'Jimmy Coughlan','','Member');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Hangarfest 2026','event'::public.committee_type,'active'::public.committee_status,'Plan and execute HangarFest 2026 as a revenue-generating, member-engagement flagship event.','Taylor Scibilia','Taylor Scibilia','','','draft'::public.charter_status,admin_id) returning id into c5;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c5,'Taylor Scibilia','','Event Chair/Coordinator'),
    (c5,'Chris Coluccio','','Member'),
    (c5,'Rick Ammirati','','Member'),
    (c5,'Brian McAuliff','','Member'),
    (c5,'Paige O''Brien','','Member'),
    (c5,'Elisa Calise','','Member'),
    (c5,'Michelle Serrado','','Member'),
    (c5,'Rob Schneider','','Member'),
    (c5,'Teresa Demarco','','Member');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Nonprofit','community'::public.committee_type,'active'::public.committee_status,'Connect and support Long Island nonprofits within the MBA community.','Taylor Scibilia','Mary Fu','Tammy Severino','Ciara Jensen','approved'::public.charter_status,admin_id) returning id into c6;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c6,'Mary Fu','','Chair'),
    (c6,'Ciara Jensen','','Secretary'),
    (c6,'Tammy Severino','','Co-Chair'),
    (c6,'Melissa Pulsinelli','','Communications Lead'),
    (c6,'Donna Donaghy','','Outreach & Membership Engagement Lead'),
    (c6,'Allison Kaylor-Flink','','Partnerships & Advocacy Lead'),
    (c6,'Lauren Vlachos','','Member'),
    (c6,'Yolanda Robano-Gross','','Member'),
    (c6,'Krista Agostinello','','Member');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Mentorship & Business Development','community'::public.committee_type,'forming'::public.committee_status,'Deliver mentorship and professional-development programming for MBA members.','Taylor Scibilia','Dennis Carroll','Joseph Beauchamp','','draft'::public.charter_status,admin_id) returning id into c7;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c7,'Dennis Carroll','','Chair'),
    (c7,'Joseph Beauchamp','','Co-Chair'),
    (c7,'Ben Cooper','','Member');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Real Estate, Construction & Development','community'::public.committee_type,'active'::public.committee_status,'Advance real estate, construction, and development priorities around the MacArthur Hub.','Taylor Scibilia','Ray Lamanna','Kevin T. Quinn, PMP, CPM','Brian Van Zandt','approved'::public.charter_status,admin_id) returning id into c8;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c8,'Ray Lamanna','','Chair'),
    (c8,'Brian Van Zandt','','Secretary'),
    (c8,'Kevin T. Quinn, PMP, CPM','','Co-Chair'),
    (c8,'Michelle D''Amore, CIC','','Programming Lead'),
    (c8,'Andrew Saggese, PE, LEED BD C','','Member'),
    (c8,'Chris Kelly','','Member'),
    (c8,'Tyler Fox, AIA, NCARB','','Member'),
    (c8,'Jim Morgo','','Member'),
    (c8,'Megan Salazar','','Member');

  insert into public.committees(name,type,status,purpose,exec_liaison,chair_name,co_chair_name,secretary_name,charter_status,created_by)
  values ('Frequent-Flyer Volunt-Heros','community'::public.committee_type,'active'::public.committee_status,'Recognize and coordinate the volunteers who power MBA events on the ground.','Taylor Scibilia','','','','draft'::public.charter_status,admin_id) returning id into c9;
  insert into public.committee_members(committee_id,name,email,member_role) values
    (c9,'Adam Holtzer','','Step & Repeat Extraordinaire'),
    (c9,'Michael Strahl','','Step & Repeat Helper'),
    (c9,'Paige O''Brien','','Registration Expert'),
    (c9,'Yesenia Gonzaga','','Registration Expert'),
    (c9,'Amanda McKenna','','Social Media & Onsite Content Guru'),
    (c9,'Teresa Demarco','','Registration Expert');
end $$;
