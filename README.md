# MBA Board Portal

Board-management PWA for the **MacArthur Business Alliance (MBA)** — the unifying voice for
businesses and the greater MacArthur Hub. *Start with the Hub. Impact Long Island.*
Next.js 16 (App Router, Turbopack) · Tailwind CSS v4 · Supabase (Auth + TOTP MFA, Postgres, RLS) ·
installable PWA. EOS/V-TO-style governance: Rocks, meetings, motions, committees, and a living
directory.

## Security model

Client-side role checks are **UI gating only**. Every rule is enforced in Postgres:

- **Row-Level Security** on every table (`supabase/migrations/002_functions_rls.sql`).
- **Immutable audit ledger** (`system_audit_logs`): populated only by `SECURITY DEFINER`
  triggers; `UPDATE`/`DELETE` blocked by trigger + `REVOKE` for **all** roles, including admins.
- **Append-only milestone notes**: same treatment.
- **MFA (TOTP) is mandatory** — `proxy.ts` requires an `aal2` session for every portal route.
- **Invite-gated sign-up** — only `jonathan@fullerhorizons.net` (founding admin) or emails in
  `board_invites` can activate an account.
- Only the publishable key ships to the client. No service-role key anywhere in this app.

## Local development

```bash
npm install
cp .env.local.example .env.local   # fill in your Supabase URL + publishable key
npm run dev
```

Migrations in `supabase/migrations/` (001 → 007) must be applied to your Supabase project
(via MCP, SQL editor, or `supabase db push`).

## First login

1. Open `/login` → “Activate your invited account” → sign up as `jonathan@fullerhorizons.net`.
   This account is auto-promoted to **admin** and seeds MBA demo data (Rocks, mission/values,
   a board meeting, and the committee rosters).
2. Scan the TOTP QR with an authenticator app — MFA enrollment is forced before entry.
3. Invite other board members from **Admin → User Access**.

## Deploy to Vercel

1. Push this folder to a Git repo → import in Vercel.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` env vars.
3. Build command `next build` (default).

## Design system

Visual language (navy `#11233D`, gold `#D1B46A` accent, brand red `#D11927`, **Archivo** display +
**Figtree** UI, boardroom background) is defined as CSS-first tokens in `app/globals.css` (Tailwind
v4 `@theme`) and applied through the shared primitives in `components/ui.tsx`. Retained bloom-green
is used for success / on-track semantics.

## Structure

```
app/login               email/password → TOTP enroll/challenge (Supabase MFA)
app/(portal)/dashboard  bulletins (sticky) + goals/meetings/milestones overview
app/(portal)/goals      Core goals (admin) + individual goals, milestones, append-only notes
app/(portal)/meetings   agendas, minutes, RSVP/attendance + quorum, motions & voting
app/(portal)/committees committee charters, officers, rosters, charter approval workflow
app/(portal)/orgchart   organization chart: board members and their committees
app/(portal)/mission    one-page Mission & Values (MBA C.A.R.E.S., focus, 10/3/1-year targets)
app/(portal)/directory  member profiles (photo, position, contact, bio)
app/(portal)/calendar   month grid: board meetings, committee check-ins, milestone dates
app/(portal)/audit      read-only immutable audit ledger (admin)
app/(portal)/admin      goal archival, bulletins, calendar manager, user directory (last login)
supabase/migrations     schema · functions/triggers/RLS · MBA seed · directory/vision · committees
proxy.ts                session + AAL2 (MFA) gate for every route
public/                 manifest, service worker, icons, boardroom background (PWA installable)
```
