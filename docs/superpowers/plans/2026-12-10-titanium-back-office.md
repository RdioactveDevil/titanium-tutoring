# Titanium Tutoring Back Office Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private back office at `/office` on the Titanium Tutoring site. It covers the CRM, families, tutors, classes, the calendar, recording lessons, and money tracking, stored in TT's own Supabase project.

**Architecture:**
- **Data and rules:** Postgres on a new, free Supabase project. Row-level security enforces who sees what. Lesson generation and lesson recording are database functions, so a tutor can't get around the rules by calling the API directly.
- **Screens:** Next.js 16 server components and server actions, using the signed-in user's Supabase session, so every query runs under row-level security. The app never holds a secret key.
- **Money:** all money figures are computed in one pure TypeScript module from rows loaded per request. The data is small (dozens of families), so nothing is cached.

**Tech Stack:** Next.js 16.2, React 19.2, TypeScript, `@supabase/ssr` and `@supabase/supabase-js`, `@date-fns/tz` and `date-fns`, `zod`, Vitest (unit tests), and a throwaway local Postgres 16 to test migrations and row-level security (`npm run test:db`).

**Spec:** `docs/superpowers/specs/2026-12-10-titanium-back-office-design.md`. Read it before any task. It's the source of every rule below.

## Global Constraints

- AGENTS.md: this Next.js has breaking changes, so read `node_modules/next/dist/docs/` before writing code. In particular:
  - middleware is now `proxy.ts` (`01-app/01-getting-started/16-proxy.md`)
  - `cookies()`, `params` and `searchParams` are async only (`02-guides/upgrading/version-16.md`)
  - server actions (`01-getting-started/07-mutating-data.md`)
- Money: integer cents, AUD. Never use floats for cents. Format as `$1,234.50`.
- Time: store `timestamptz` and dates as `date`. Display and calculate local dates in `Australia/Adelaide`.
- Defaults (spec), stored in the `settings` row:
  - `notice_hours` = 24
  - `low_hours_threshold` = 2
  - `stale_enquiry_days` = 7
  - `gst_registered` = false
- Expense categories seeded: Tutor pay, Rent, Advertising, Software, Resources, Other.
- CRM stages, in order: `new`, `contacted`, `trial_booked`, `enrolled`, `not_proceeding`. Labels: New enquiry, Contacted, Trial booked, Enrolled, Not proceeding.
- Tutors must never be able to read fees, prices, charge flags, family balances, payments, adjustments, expenses, enquiries, or other tutors' lessons. This is enforced in the database, not only by hiding screens.
- The app uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. No Supabase secret or service key anywhere in app code.
- Public-site changes are limited to:
  - the contact form: an optional "Student's first name" field, a hidden honeypot field, and a second submit to TT
  - a footer "Staff login" link
  - `robots.ts` disallowing `/office`
  - hiding the marketing Nav, Footer, cookie banner and analytics on `/office`

  Nothing else on the marketing site changes.
- Every `/office` page sets `robots: { index: false, follow: false }`.
- Tutor screens must work on a 375px-wide phone.
- The Supabase project is TT's own, never GradeFarm's (`pslpxawrfpcuwnupdfbs`).

## Review Focus

1. **Daylight saving:** a weekly 4:00pm Adelaide class stays at 4:00pm local across the April and October changes. Pinned in Task 4: `dst_keeps_local_time`.
2. **Two people loading the calendar at once:** lesson generation runs twice concurrently or back-to-back and must not create duplicates. Pinned in Task 4: `ensure_is_idempotent`.
3. **Changing a class's time, or ending an enrolment, after some lessons are recorded or moved:** recorded lessons and individually moved lessons are untouched, and history keeps its students. Pinned in Task 4: `reschedule_keeps_recorded_and_moved`, `enrolment_end_keeps_history`.
4. **Re-recording a lesson the admin has overridden:** the admin's charge and pay flags survive a tutor re-recording it. Pinned in Task 5: `rerecord_keeps_admin_override`.
5. **Empty or awkward money data:** a term with zero lessons, a student with no hour packs, or a family with no rows. No `NaN`, no division by zero, owing is 0, and the full term fee still counts as owing. Pinned in Task 7: `term fee with no lessons`, `pack-less student`.

---

## File map

```
supabase/migrations/20261210000001_office_schema.sql      tables, constraints, seeds
supabase/migrations/20261210000002_office_access.sql      helper fns, RLS, signup gate, roster fn, receipts bucket
supabase/migrations/20261210000003_office_lessons.sql     lesson generation + student sync fns
supabase/migrations/20261210000004_office_recording.sql   record_lesson, override_lesson_flags, submit_enquiry
supabase/tests/office/*.sql                                SQL tests (one file per area)
supabase/tests/office/_stubs.sql                           minimal Supabase auth/storage stand-ins
scripts/office/db-test.mjs                                 throwaway Postgres runner for the SQL tests
lib/office/types.ts                                        row types shared by app code
lib/office/time.ts                                         Adelaide date helpers
lib/office/money.ts                                        pure money engine
lib/office/format.ts                                       cents/date formatting
lib/office/csv.ts                                          CSV builder
lib/office/enquiry.ts                                      contact-form → enquiry mapping + rate limiter
lib/office/calendar-layout.ts                              lesson positioning in the week grid
lib/office/supabase/server.ts, browser.ts                  Supabase clients
lib/office/auth.ts                                         requireStaff / requireAdmin
lib/office/data/*.ts                                       query helpers per area
proxy.ts                                                   session refresh for /office
app/components/SiteChrome.tsx                              hides marketing chrome on /office
app/office/**                                              back-office pages and server actions
app/api/enquiries/route.ts                                 public enquiry endpoint
app/api/office/export/route.ts                             CSV export
.github/workflows/office-backup.yml                        weekly encrypted backup
docs/office-setup.md                                       owner setup checklist
tests/office/*.test.ts                                     Vitest tests
```

---

### Task 1: Tooling and the SQL test harness

**Files:**
- Modify: `package.json` (deps and scripts)
- Create: `vitest.config.ts`, `scripts/office/db-test.mjs`, `supabase/tests/office/_stubs.sql`, `supabase/tests/office/00_smoke.sql`, `tests/office/smoke.test.ts`

**Interfaces:**
- Produces: `npm test` (Vitest, `tests/**/*.test.ts`) and `npm run test:db`.
  - `test:db` starts a throwaway Postgres 16, loads `_stubs.sql`, applies every `supabase/migrations/*.sql` in name order, then runs each `supabase/tests/office/[0-9]*.sql` in its own transaction that is rolled back afterwards.
  - It exits non-zero on the first error and prints the file name and the error.
- Produces: a line `-- @include <repo-relative path>` in a test file is replaced by that file's contents before it runs (used by Task 17).
- Produces: the conventions for SQL tests:
  - Act as a user with `select office_test.login('<uuid>')`, which sets the `request.jwt.claims` sub and `set local role authenticated`.
  - Act as the public with `select office_test.as_anon()`.
  - Reset to the owner with `reset role`.
  - Assert with `do $$ begin if <cond> then raise exception '<test name>: <why>'; end if; end $$;`.
- Produces: `_stubs.sql`, which creates:
  - the roles `anon`, `authenticated` and `service_role`
  - schema `auth` with `auth.users(id uuid pk, email text unique, created_at timestamptz default now())`
  - `auth.uid()` (reads `current_setting('request.jwt.claims', true)::json->>'sub'`) and `auth.jwt()`
  - schema `storage` with `storage.buckets(id text pk, name text, public bool)` and `storage.objects(id uuid default gen_random_uuid() pk, bucket_id text, name text, owner uuid)`, with RLS enabled on `storage.objects`
  - schema `office_test` with `login(uuid)` and `as_anon()`

- [ ] **Step 1:** Add dependencies:
  - `npm install @supabase/supabase-js @supabase/ssr @date-fns/tz date-fns zod`
  - `npm install -D vitest pg @types/pg`
  - Add scripts `"test": "vitest run"` and `"test:db": "node scripts/office/db-test.mjs"`.
- [ ] **Step 2:** Write `tests/office/smoke.test.ts` (`expect(1+1).toBe(2)`) and `supabase/tests/office/00_smoke.sql`.
  - The SQL test asserts `auth.uid()` is null at first.
  - Then, after `office_test.login('00000000-0000-0000-0000-000000000001')`, it asserts `auth.uid()` equals that uuid.
- [ ] **Step 3:** Implement `scripts/office/db-test.mjs`.
  - Binaries live in `/usr/lib/postgresql/16/bin`; override with `PG_BIN`.
  - Run `initdb` and `pg_ctl` in a fresh `fs.mkdtemp` directory on a free port. When `process.getuid() === 0`, run them as the `postgres` user via `runuser -u postgres --`.
  - Connect with `pg`, run the files as described above, and stop and remove the cluster in a `finally` block.
- [ ] **Step 4:** Run `npm test && npm run test:db`. Expected: both pass. The db runner prints `00_smoke.sql ok`.
- [ ] **Step 5:** Commit: `chore(office): add Vitest and local Postgres SQL test harness`.

---

### Task 2: Schema

**Files:**
- Create: `supabase/migrations/20261210000001_office_schema.sql`, `supabase/tests/office/10_schema.sql`, `lib/office/types.ts`

**Interfaces:**
- Produces these tables, all in `public`. Every `id` is `uuid default gen_random_uuid()` and every row has `created_at timestamptz default now()`.

| Table | Columns (constraints) |
|---|---|
| `staff` | `id uuid pk references auth.users on delete cascade`, `role text check in ('admin','tutor')`, `full_name text not null`, `email text not null unique`, `phone text`, `colour text not null default '#1f3a5f'`, `on_costs_pct numeric(5,2) not null default 0 check >= 0`, `active bool not null default true` |
| `staff_invites` | `email text pk` (store lowercased), `role text check in ('admin','tutor')`, `full_name text not null`, `invited_at timestamptz default now()` |
| `tutor_rates` | `id`, `tutor_id → staff`, `hourly_cents int not null check > 0`, `effective_from date not null`, unique `(tutor_id, effective_from)` |
| `settings` | `id int pk check (id = 1)`, `notice_hours int not null default 24`, `low_hours_threshold numeric(6,2) not null default 2`, `stale_enquiry_days int not null default 7`, `gst_registered bool not null default false`; seed the single row |
| `expense_categories` | `id`, `name text unique not null`; seed the six spec categories |
| `terms` | `id`, `name text not null`, `starts_on date`, `ends_on date`, check `ends_on >= starts_on` |
| `families` | `id`, `parent_name text not null`, `email text`, `phone text`, `other_contacts text`, `notes text`, `status text not null default 'active' check in ('prospective','active','inactive')` |
| `students` | `id`, `family_id → families on delete cascade`, `first_name text not null`, `last_name text`, `year_level text`, `school text`, `subjects text`, `active bool default true` |
| `enquiries` | `id`, `parent_name`, `student_first_name`, `year_level`, `school`, `subject`, `state`, `email`, `phone`, `message` (all text), `source text not null check in ('website','phone','referral','other')`, `stage text not null default 'new'` (the five stages), `not_proceeding_reason text`, `last_contacted_at timestamptz`, `family_id → families on delete set null`, `student_id → students on delete set null` |
| `enquiry_notes` | `id`, `enquiry_id → enquiries on delete cascade`, `author_id → staff`, `body text not null` |
| `classes` | `id`, `name text not null`, `subject text`, `kind text check in ('one_to_one','group')`, `mode text check in ('online','in_person')`, `location text`, `gradefarm_link text`, `tutor_id → staff not null`, `weekday smallint check between 0 and 6` (0 = Sunday, Adelaide), `start_time time`, `duration_minutes int not null check > 0`, `starts_on date not null`, `ends_on date`, `archived bool default false`; check `(weekday is null) = (start_time is null)` |
| `enrolments` | `id`, `student_id → students on delete cascade`, `class_id → classes on delete cascade`, `starts_on date not null`, `ends_on date`, `pricing text check in ('per_lesson','per_term','hour_pack')`, `rate_cents int`, `term_fee_cents int`; checks: `per_lesson` ⇒ `rate_cents > 0`, `per_term` ⇒ `term_fee_cents >= 0` |
| `enrolment_term_fees` | `enrolment_id → enrolments on delete cascade`, `term_id → terms on delete cascade`, `fee_cents int not null check >= 0`, pk `(enrolment_id, term_id)` |
| `lessons` | `id`, `class_id → classes on delete cascade` (nullable for one-offs), `tutor_id → staff not null`, `scheduled_for timestamptz` (the original slot, null for one-offs), `starts_at timestamptz not null`, `duration_minutes int not null`, `mode text`, `location text`, `gradefarm_link text` (null = use the class's), `is_trial bool default false`, `status text not null default 'scheduled' check in ('scheduled','happened','cancelled')`, `cancelled_by text check in ('family','tutor','tt')`, `notice_at timestamptz`, `pay_tutor bool`, `flags_overridden bool default false`, `recorded_by uuid → staff`, `recorded_at timestamptz`; unique `(class_id, scheduled_for)`; index `(starts_at)`, `(tutor_id, starts_at)` |
| `lesson_students` | `lesson_id → lessons on delete cascade`, `student_id → students on delete cascade`, `attendance text check in ('present','absent')`, `notice_at timestamptz`, `charge bool`, pk `(lesson_id, student_id)` |
| `hour_packs` | `id`, `student_id → students on delete cascade`, `sold_on date not null`, `hours numeric(6,2) not null check > 0`, `price_cents int not null check >= 0`, `is_carry_over bool default false`, `note text` |
| `payments` | `id`, `family_id → families on delete cascade`, `received_on date not null`, `amount_cents int not null check > 0`, `method text not null default 'bank_transfer'`, `reference text`, `note text` |
| `adjustments` | `id`, `family_id → families on delete cascade`, `on_date date not null`, `kind text check in ('opening_balance','charge','credit')`, `amount_cents int not null` (positive = family owes more; `credit` must be < 0 and `charge` > 0), `note text` |
| `expenses` | `id`, `spent_on date not null`, `amount_cents int not null check > 0`, `gst_cents int not null default 0 check (gst_cents >= 0 and gst_cents <= amount_cents)`, `category_id → expense_categories not null`, `supplier text`, `note text`, `receipt_path text` |

- Produces `lib/office/types.ts`: one exported interface per table, with fields as above, named `Staff`, `StaffInvite`, `TutorRate`, `Settings`, `ExpenseCategory`, `Term`, `Family`, `Student`, `Enquiry`, `EnquiryNote`, `Class`, `Enrolment`, `EnrolmentTermFee`, `Lesson`, `LessonStudent`, `HourPack`, `Payment`, `Adjustment` and `Expense`. DB `numeric` becomes `number`, dates become `string` (`YYYY-MM-DD`), timestamps become ISO `string`. Also the string-union types `Stage`, `Pricing`, `LessonStatus`, `CancelledBy`, `ClassKind` and `Mode`, and `STAGES: { value: Stage; label: string }[]` in spec order with the spec labels.

- [ ] **Step 1:** Write `10_schema.sql`, asserting:
  - `settings` has exactly one row with the spec defaults (24, 2, 7, false)
  - the six categories exist
  - a `per_lesson` enrolment with null `rate_cents` fails
  - a `credit` adjustment with a positive amount fails
  - a second lesson with the same `(class_id, scheduled_for)` fails
  - a class with a weekday but no start time fails
- [ ] **Step 2:** `npm run test:db`. Expected: FAIL (tables missing).
- [ ] **Step 3:** Write the migration and `lib/office/types.ts`.
- [ ] **Step 4:** `npm run test:db && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(office): database schema`.

---

### Task 3: Access rules

**Files:**
- Create: `supabase/migrations/20261210000002_office_access.sql`, `supabase/tests/office/20_access.sql`

**Interfaces:**
- Produces SQL functions (all `stable security definer set search_path = public`):
  - `is_admin() returns bool`: an active staff row with role admin for `auth.uid()`
  - `is_staff() returns bool`: an active staff row for `auth.uid()`
- Produces the signup gate:
  - A trigger `before insert on auth.users` raises `'not invited'` unless `lower(new.email)` is in `staff_invites`.
  - A trigger `after insert on auth.users` creates the `staff` row from the invite (role, full_name, email) and deletes the invite.
- Produces `tutor_lesson_roster(p_lesson_ids uuid[])`, a `security definer` function.
  - Returns `table(lesson_id uuid, student_id uuid, first_name text, last_name text, year_level text, subjects text, parent_phone text, attendance text)`.
  - Rows only for lessons whose `tutor_id = auth.uid()`, or all rows when `is_admin()`. It never returns `charge`.
- Produces the RLS policies:
  - Every table has RLS enabled. Admin gets all operations on every table via `is_admin()`.
  - The tutor additions are:
    - `staff`: select own row
    - `tutor_rates`: select own
    - `lessons`: select where `tutor_id = auth.uid()`
    - `classes`: select where `tutor_id = auth.uid()` or a lesson in it has `tutor_id = auth.uid()`
  - Tutors get nothing else. Anon gets nothing.
  - Revoke all on these tables from `anon`, and grant select/insert/update/delete to `authenticated`.
- Produces the private storage bucket `receipts`, with admin-only policies on `storage.objects` where `bucket_id = 'receipts'`.

- [ ] **Step 1:** Write `20_access.sql`. It inserts two invites and two `auth.users` (an admin A and tutors T1 and T2), then asserts:
  - signing up an un-invited email raises `not invited`
  - the staff rows were created and the invites deleted
  - logged in as T1:
    - `select count(*) from families` = 0, even though a family exists
    - the same is true for `enquiries`, `payments`, `adjustments`, `expenses`, `enrolments`, `hour_packs`, `lesson_students`, `students`, `settings`, `terms`, `staff_invites`
    - T1 sees only their own lessons, not T2's
    - T1 can't update a lesson (0 rows affected)
    - `tutor_lesson_roster` returns T1's students with the parent phone, and no rows for T2's lesson
  - as anon: every table returns 0 rows or permission denied
  - as A: everything is visible
- [ ] **Step 2:** `npm run test:db`. Expected: FAIL.
- [ ] **Step 3:** Write the migration.
- [ ] **Step 4:** `npm run test:db`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(office): row-level access rules and staff signup gate`.

---

### Task 4: Lesson generation

**Files:**
- Create: `supabase/migrations/20261210000003_office_lessons.sql`, `supabase/tests/office/30_lessons.sql`

**Interfaces:**
- Produces `sync_class_lessons(p_class_id uuid, p_until date default null) returns int` (security definer, admin only, otherwise raises `'forbidden'`). For a weekly class (weekday set), it:
  1. **Deletes** that class's lessons where `status = 'scheduled'` and `recorded_at is null`, and `starts_at = scheduled_for` (not moved), and `scheduled_for > now()`, and the slot no longer fits the pattern or lies outside `starts_on..ends_on`.
  2. **Inserts** the missing slots. The slot is `((d + start_time) at time zone 'Australia/Adelaide')` for every date `d` on that weekday from `greatest(starts_on, today)` to `least(coalesce(ends_on, far), coalesce(p_until, today + 182))`, where today is `(now() at time zone 'Australia/Adelaide')::date`. Past lessons are never generated. Use `on conflict (class_id, scheduled_for) do nothing`. Copy tutor, duration and mode from the class.
  3. **Syncs students** on the class's lessons that are `scheduled` and unrecorded:
     - insert a `lesson_students` row for each enrolment active on the lesson's Adelaide date
     - delete rows for students with no active enrolment that date

  It returns the number of lessons inserted. One-off classes (null weekday) only get step 3.
- Produces `ensure_lessons_through(p_until date) returns void` (security definer, any `is_staff()`). For every non-archived weekly class it runs only steps 2 and 3 (insert missing slots, sync students), and never deletes. Tutors may call it so their calendar fills in. Steps 2 and 3 live in one internal function that both public functions call.

- [ ] **Step 1:** Write `30_lessons.sql` with these tests (as admin):
  - `weekly_generation`: a Thursday 16:00, 60-minute class starting 2027-02-04 and ending 2027-03-04 gives exactly 5 lessons.
  - `dst_keeps_local_time`: a class over 2027-04-01..2027-04-15 (DST ends 2027-04-04). Every lesson's `starts_at at time zone 'Australia/Adelaide'` has time 16:00.
  - `ensure_is_idempotent`: calling `sync_class_lessons` twice inserts 0 the second time, and the count is unchanged.
  - `reschedule_keeps_recorded_and_moved`:
    - Generate lessons, mark one recorded (`status='happened'`, `recorded_at=now()`), and move another (`starts_at = scheduled_for + interval '1 day'`).
    - Change the class to Friday and sync.
    - Both survive. All other future Thursday lessons are gone, and Friday lessons exist.
  - `enrolment_end_keeps_history`: a student with a recorded lesson. Set the enrolment `ends_on` to yesterday and sync. The recorded lesson keeps the student, and future lessons drop them.
  - `tutor_cannot_delete`: as a tutor, `sync_class_lessons` raises `forbidden`, and `ensure_lessons_through` inserts without deleting.
- [ ] **Step 2:** `npm run test:db`. Expected: FAIL.
- [ ] **Step 3:** Write the migration.
- [ ] **Step 4:** `npm run test:db`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(office): weekly lesson generation and student sync`.

---

### Task 5: Recording lessons and public enquiries (database)

**Files:**
- Create: `supabase/migrations/20261210000004_office_recording.sql`, `supabase/tests/office/40_recording.sql`, `supabase/tests/office/41_enquiry.sql`

**Interfaces:**
- Produces `record_lesson(p_lesson_id uuid, p_status text, p_absent uuid[] default '{}', p_absent_notice jsonb default '{}', p_cancelled_by text default null, p_notice_at timestamptz default null) returns void` (security definer).
  - Allowed for admin or the lesson's tutor, otherwise raises `forbidden`.
  - `p_absent_notice` maps `student_id → notice timestamptz`.
  - It sets status, `cancelled_by`, `notice_at`, attendance, `recorded_by` and `recorded_at`.
  - Unless `flags_overridden`, it sets `pay_tutor` and each `lesson_students.charge` by the spec table, with `notice_hours` from `settings`. Notice counts as "enough" when `starts_at - notice >= notice_hours`:
    - happened → pay true. Present → charge true. Absent without notice, or with too little → charge true. Absent with enough notice → charge false.
    - cancelled by tutor or tt → pay false, every charge false.
    - cancelled by family on a `one_to_one` (or a one-off) → enough notice: pay false, charge false. Otherwise pay true, charge true.
    - cancelled by family on a `group` lesson → raises `'record absence instead'`.
    - trial lesson → charge always false. Pay follows the rules above.
    - `p_notice_at` defaults to `now()` when cancelling.
- Produces `override_lesson_flags(p_lesson_id uuid, p_pay_tutor bool, p_charges jsonb) returns void` (admin only). It sets the flags and `flags_overridden = true`. `p_charges` maps `student_id → bool`.
- Produces `submit_enquiry(p jsonb) returns uuid` (security definer, granted to `anon`).
  - Inserts an enquiry with `source 'website'` and `stage 'new'` from keys `parent_name, student_first_name, year_level, school, subject, state, email, phone, message`.
  - Every value is trimmed and cut to 2000 characters.
  - It requires a non-empty `parent_name` and an `email` or `phone`, otherwise raises `'invalid enquiry'`.
- Produces a trigger on `enquiry_notes` insert that sets `enquiries.last_contacted_at = now()`.

- [ ] **Step 1:** Write `40_recording.sql`, with one assertion per spec table row, named by row:
  - `present`
  - `absent_no_notice`
  - `absent_late_notice` (notice 23h before)
  - `absent_enough_notice` (25h)
  - `family_cancel_1to1_enough` / `_late`
  - `tutor_cancel`
  - `tt_cancel`
  - `group_family_cancel_raises`
  - `trial_happened` (charge false, pay true)

  Plus:
  - `notice_setting_respected`: set `notice_hours` = 48, and 25h notice is now charged.
  - `rerecord_keeps_admin_override`: admin overrides pay=false and charge=false, then the tutor re-records `happened`, and the flags are unchanged.
  - `other_tutor_forbidden`.
- [ ] **Step 2:** Write `41_enquiry.sql`:
  - as anon, `submit_enquiry` returns an id, with stage `new` and source `website`
  - missing both email and phone raises
  - a 5000-character message is stored as 2000 characters
  - as anon, `select` from enquiries returns nothing
  - inserting a note updates `last_contacted_at`
- [ ] **Step 3:** `npm run test:db`. Expected: FAIL.
- [ ] **Step 4:** Write the migration.
- [ ] **Step 5:** `npm run test:db`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat(office): lesson recording rules and public enquiry intake`.

---

### Task 6: Provision TT's Supabase project (owner-visible step)

**Files:**
- Create: `docs/office-setup.md`
- Local only, gitignored: `.env.local`

**Interfaces:**
- Produces: a live project named `titanium-tutoring-office` in the existing "Titanium Tutoring" organisation (`tsfnyuhucxvphbreldjb`), on the free plan, region `ap-southeast-2` (Sydney), with migrations 1–4 applied.
- Produces: the env vars `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

- [ ] **Step 1: Confirm with the owner first.** Tell the owner the project name, the region, and that it's a free-plan project, and get a yes. Don't create anything without that yes.
- [ ] **Step 2:** Create the project with the Supabase MCP `create_project` (load it with ToolSearch, and follow any cost confirmation its schema asks for). Wait until `get_project` shows `ACTIVE_HEALTHY`.
- [ ] **Step 3:** Apply each migration with MCP `apply_migration`, using the file name minus the timestamp. Run `get_advisors` (security) and fix any finding about these tables. A warning on the definer roster function is expected and accepted.
- [ ] **Step 4:** Write `.env.local` from MCP `get_project_url` and `get_publishable_keys`. Write `docs/office-setup.md` with the owner's checklist:
  1. Add the two env vars wherever the site runs (Replit Secrets, and the production host).
  2. Set up Supabase Auth custom SMTP with Resend (Auth → SMTP). Set the Site URL and redirect URL to `<site>/office/auth/confirm`.
  3. Create the first admin: insert the owner's email into `staff_invites` with role admin (via the dashboard SQL editor), then sign up at `/office/signup`.
  4. Add the backup secrets (Task 17).
  5. Before go-live, run `supabase/office-wipe-test-data.sql` (Task 17).
- [ ] **Step 5:** Ask the owner for their email and insert it into `staff_invites` as admin via MCP `execute_sql`. Don't put it in any file.
- [ ] **Step 6:** Commit: `docs(office): setup checklist`.

---

### Task 7: The money engine

**Files:**
- Create: `lib/office/money.ts`, `lib/office/format.ts`, `tests/office/money.test.ts`, `tests/office/format.test.ts`

**Interfaces:**
- Consumes: row types from `lib/office/types.ts`.
- Produces in `money.ts`:

```ts
export interface MoneyInput {
  today: string                       // Adelaide date YYYY-MM-DD
  gstRegistered: boolean
  students: Pick<Student, 'id' | 'family_id'>[]
  classes: Pick<Class, 'id' | 'tutor_id'>[]
  enrolments: Enrolment[]
  terms: Term[]
  termFees: EnrolmentTermFee[]
  lessons: Pick<Lesson, 'id' | 'class_id' | 'tutor_id' | 'starts_at' | 'duration_minutes' | 'status' | 'pay_tutor' | 'is_trial'>[]
  lessonStudents: Pick<LessonStudent, 'lesson_id' | 'student_id' | 'charge'>[]
  hourPacks: HourPack[]
  payments: Payment[]
  adjustments: Adjustment[]
  rates: TutorRate[]
  staff: Pick<Staff, 'id' | 'on_costs_pct'>[]
}
export interface LessonStudentValue { lessonId: string; studentId: string; enrolmentId: string | null; pricing: Pricing | null; valueCents: number; hoursUsed: number; charged: boolean }
export function lessonStudentValues(input: MoneyInput): LessonStudentValue[]
export function hoursLeft(input: MoneyInput): Map<string, number>                 // studentId → hours (may be negative)
export interface LedgerEntry { date: string; kind: 'lesson' | 'term_fee' | 'hour_pack' | 'adjustment' | 'payment'; amountCents: number; label: string; refId: string }
export function familyLedger(input: MoneyInput, familyId: string): { entries: LedgerEntry[]; chargedCents: number; paidCents: number; owingCents: number }
export function tutorPay(input: MoneyInput, tutorId: string, from: string, to: string): { lessons: { lessonId: string; startsAt: string; hours: number; payCents: number }[]; hours: number; payCents: number }
export type WorthKey = 'class' | 'student' | 'tutor' | 'month'
export interface WorthRow { key: string; valueCents: number; tutorCostCents: number; worthCents: number }
export function worth(input: MoneyInput, groupBy: WorthKey, from: string, to: string): WorthRow[]
export function gstPart(cents: number, registered: boolean): number              // Math.round(cents / 11) or 0
export function cashByMonth(payments: Payment[], expenses: Expense[], from: string, to: string): { month: string; inCents: number; outCents: number; netCents: number }[]
```

The rules, from the spec, that the tests pin down:
- **Which lessons count:**
  - A lesson is *charged* for a student when `lesson_students.charge === true`.
  - An unrecorded lesson (`charge` null) contributes no value and no owing.
  - A lesson's pricing comes from the enrolment for that student and `class_id` whose `starts_on..ends_on` contains the lesson's Adelaide date. No enrolment (a one-off or trial) means value 0.
- **per_lesson:** the value is `rate_cents`. It's owed on the lesson's Adelaide date.
- **per_term, owing:**
  - For each term overlapping the enrolment, the fee is the `termFees` override if there is one, otherwise `term_fee_cents`.
  - It's owed on `max(term.starts_on, enrolment.starts_on)`, and only if that date ≤ `today`.
- **per_term, value:**
  - The term's fee is spread over that student's lessons in that class within the term, counting every lesson whose `charge !== false` (future scheduled ones included).
  - Only charged lessons appear in the values.
  - Split into whole cents with the remainder going to the earliest lessons, so the parts sum to the fee.
  - Lessons outside any term get value 0.
- **hour_pack:**
  - Charged lessons consume `duration/60` hours, oldest lesson first, from packs ordered `(sold_on, id)`. They take from the oldest pack with hours left, even a pack sold after the lesson.
  - The value is `price/hours × hours taken` from each pack, rounded per lesson.
  - Hours beyond every pack are valued at the newest pack's hourly price, or 0 if there are no packs.
  - The pack price is owed on `sold_on`.
- **Adjustments and payments:** adjustments are owed on `on_date` at their signed amount. Payments reduce owing. `owingCents = chargedCents - paidCents`.
- **Tutor pay:**
  - For each lesson with `pay_tutor === true`, pay is `round(duration/60 × hourly_cents)`.
  - The rate used is the one with the latest `effective_from` on or before the lesson's Adelaide date.
  - `tutorCostCents` in `worth` = pay × (1 + on_costs_pct/100), rounded.
- **Worth:**
  - Value is summed for charged lessons in `from..to` (Adelaide dates), minus `gstPart` when registered. Tutor cost is summed for paid lessons in range.
  - Group by `class_id` (one-offs under `'one-off'`), student, tutor, or the `YYYY-MM` Adelaide month.
  - Group-by-student splits a lesson's tutor cost evenly across its charged students.

- [ ] **Step 1:** Write `money.test.ts`. Each test builds a small `MoneyInput` with a `fixture()` helper:
  - `per lesson: 3 charged lessons at $70 → value 21000, owing 21000 before payments, 1000 after a $200 payment`
  - `per term: $650 over 10 lessons → each 6500; one cancelled-no-charge → 9 lessons, 7223/7222… summing to 65000`
  - `per term owing: enrolled mid-term on 2027-03-01 → fee owed 2027-03-01; not owed when today < term start`
  - `per term override: term fee override 40000 used instead of 65000`
  - `term fee with no lessons: no values, no NaN, fee still owed`
  - `hour pack: 10h for $600, three 1.5h lessons → 4.5h used, 5.5 left, each lesson 9000`
  - `hour pack FIFO: pack A 2h@$100/h then pack B 10h@$60/h; a 3h lesson → 20000 + 6000 = 26000`
  - `overdrawn: 1h left, 2h lesson → -1 left; extra hour valued at newest pack rate; next pack absorbs it`
  - `pack-less student: hour_pack enrolment, no packs → value 0, hours -1.5, no NaN`
  - `unrecorded lesson: charge null → no value, no owing`
  - `tutor pay: rate change on 2027-03-01 uses old rate before, new rate after; on-costs 12% in worth not in tutorPay`
  - `worth by month in Adelaide: lesson at 2027-02-28T14:00Z counts in 2027-03`
  - `gst: registered → gstPart(11000)=1000 and worth excludes it; not registered → 0`
  - `adjustments: opening balance 5000 + credit -2000 → owing 3000`
  - `cashByMonth: payments and expenses bucketed by month`
- [ ] **Step 2:** `npx vitest run tests/office/money.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `money.ts`. Use `lib/office/time.ts`'s `adelaideDate(iso)`, created here as `export function adelaideDate(iso: string): string` with `@date-fns/tz` `TZDate`. Also implement `format.ts`: `formatCents(cents: number): string` (`$1,234.50`, with negatives as `-$20.00`) and `formatAdelaide(iso: string, pattern: string): string`.
- [ ] **Step 4:** Write `format.test.ts` (`formatCents(123450) === '$1,234.50'`, `formatCents(-2000) === '-$20.00'`). Run `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(office): money engine`.

---

### Task 8: Auth, shell and public-site separation

**Files:**
- Create:
  - `lib/office/supabase/server.ts`, `lib/office/supabase/browser.ts`, `lib/office/auth.ts`
  - `proxy.ts`
  - `app/components/SiteChrome.tsx`
  - `app/office/layout.tsx`, `app/office/office.css`, `app/office/page.tsx`
  - `app/office/login/page.tsx`, `app/office/signup/page.tsx`, `app/office/auth/confirm/route.ts`, `app/office/actions/auth.ts`
  - `tests/office/robots.test.ts`, `tests/office/nav.test.ts`
- Modify: `app/layout.tsx` (wrap Nav, Footer, CookieBanner and the GA scripts in `SiteChrome`), `app/robots.ts`, `app/components/Footer.tsx`

**Interfaces:**
- Produces:
  - `createOfficeClient(): Promise<SupabaseClient>`, a server client via `@supabase/ssr` `createServerClient` with `await cookies()`.
  - `createBrowserOfficeClient(): SupabaseClient`.
  - `requireStaff(): Promise<{ supabase: SupabaseClient; staff: Staff }>`, which redirects to `/office/login` when signed out or when there's no active staff row.
  - `requireAdmin()`, which is the same but also redirects tutors to `/office/calendar`.
- Produces `officeNav(role: 'admin' | 'tutor'): { href: string; label: string }[]` in `lib/office/auth.ts`:
  - admin: Dashboard `/office`, Enquiries `/office/enquiries`, Calendar `/office/calendar`, Families `/office/families`, Classes `/office/classes`, Tutors `/office/tutors`, Money `/office/money`, Settings `/office/settings`
  - tutor: Calendar `/office/calendar`, My pay `/office/pay`
- Produces `proxy.ts`, matched to `/office/:path*`, which refreshes the Supabase session cookie, following the `@supabase/ssr` Next guide adapted to `proxy`.
- Produces `SiteChrome({ children, position })`, a client component using `usePathname()`. It renders nothing when the path starts with `/office`.
- Signup only works for invited emails (the DB gate from Task 3). The page says so on the `not invited` error. Login is email and password.

- [ ] **Step 1:** Write the tests:
  - `robots.test.ts`: `robots().rules` disallows `/office` and still disallows `/contact/thank-you`.
  - `nav.test.ts`: `officeNav('tutor')` has no `/office/money`, `/office/families` or `/office/enquiries`, and `officeNav('admin')` has all eight.
- [ ] **Step 2:** `npx vitest run`. Expected: FAIL.
- [ ] **Step 3:** Implement the files above. `app/office/layout.tsx`:
  - exports `metadata = { robots: { index: false, follow: false }, title: 'TT Office' }`
  - renders a compact top bar with `officeNav(staff.role)` and sign out
  - imports `office.css`, using `globals.css` tokens (`--navy`, `--gold-600`, `--sp-*`)

  `app/office/page.tsx` sends tutors to `/office/calendar` and shows admins the dashboard, filled in by Task 16. Footer: add `<Link href="/office/login">Staff login</Link>` at the end of the Company column.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run lint && npm run build`. Expected: PASS.
- [ ] **Step 5:** Manual check with `npm run dev`:
  - `/` still shows the Nav and Footer, now with Staff login.
  - `/office` redirects to login, with no marketing nav and no cookie banner.
  - Sign up with the invited owner email, confirm, and land on the dashboard.
- [ ] **Step 6:** Commit: `feat(office): auth, office shell and public-site separation`.

---

### Task 9: Tutors and settings

**Files:**
- Create: `app/office/tutors/page.tsx`, `app/office/tutors/[id]/page.tsx`, `app/office/tutors/actions.ts`, `app/office/settings/page.tsx`, `app/office/settings/actions.ts`, `lib/office/data/staff.ts`, `tests/office/validation.test.ts`, `lib/office/validation.ts`

**Interfaces:**
- Produces `lib/office/validation.ts`, with zod schemas used by every server action in later tasks:
  - `centsFromDollars` (`"70"`, `"70.5"` and `"$1,200.00"` become integers. Rejects negatives unless `allowNegative`.)
  - `dateYmd`
  - `tutorInput` (full_name, email, phone, colour, on_costs_pct 0–100)
  - `rateInput` (hourly dollars → cents, effective_from)
  - `termInput` (name, starts_on ≤ ends_on)
  - `settingsInput` (notice_hours 0–168, low_hours_threshold ≥ 0, stale_enquiry_days 1–90, gst_registered)
- Produces these actions:
  - `inviteTutor(form)`: inserts into `staff_invites` with role tutor, and shows the signup link `/office/signup` to send.
  - `updateTutor(id, form)`
  - `addRate(id, form)`
  - `setTutorActive(id, active)`
  - `saveSettings(form)`
  - `saveTerm(form)` and `deleteTerm(id)`
  - `addCategory(name)`
- Produces `listTutors(supabase): Promise<(Staff & { currentRateCents: number | null })[]>`.

- [ ] **Step 1:** Write `validation.test.ts`:
  - `centsFromDollars`: `"$1,200.00"` → 120000, `"70.5"` → 7050, `"-5"` rejects
  - `termInput` with `ends_on` before `starts_on` rejects
  - `settingsInput` with `notice_hours: 200` rejects
- [ ] **Step 2:** `npx vitest run tests/office/validation.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the validation, the actions (each calls `requireAdmin()` first), and the pages:
  - **Tutors list:** name, colour swatch, current rate, active.
  - **Tutor page:** details, rate history with an add-rate form, on-costs %, and deactivate.
  - **Settings:** the four settings, a terms table, and categories.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run lint`. Expected: PASS. Manual check: invite a tutor, add a rate, and add Term 1 2027 (27 Jan to 11 Apr).
- [ ] **Step 5:** Commit: `feat(office): tutors, pay rates and settings`.

---

### Task 10: Families and students

**Files:**
- Create: `app/office/families/page.tsx`, `app/office/families/new/page.tsx`, `app/office/families/[id]/page.tsx`, `app/office/families/actions.ts`, `lib/office/data/families.ts`

**Interfaces:**
- Consumes: `validation.ts` and `money.ts` (`familyLedger` and `hoursLeft` are wired in by Task 14).
- Produces these actions:
  - `createFamily(form): Promise<string>` (with its first student, status `active`)
  - `updateFamily(id, form)`
  - `addStudent(familyId, form): Promise<string>`
  - `updateStudent(id, form)`
  - `setFamilyStatus(id, status)`
  - `addOpeningBalance(familyId, cents, note)`, which inserts an `adjustments` row with kind `opening_balance`
- Produces `getFamily(supabase, id)`, which returns the family, students, each student's enrolments with class names, and a link to its enquiry.
- Extends `lib/office/validation.ts` with `familyInput` and `studentInput`. Tests in `validation.test.ts`: `familyInput` requires `parent_name`.

- [ ] **Step 1:** Add the validation tests. Run them. Expected: FAIL.
- [ ] **Step 2:** Implement the actions and pages:
  - **Families list:** a search box, a status filter (active by default), parent, students, and phone.
  - **Family page:** details, students, enrolments, and placeholders for the Money section (Task 14).
  - **New family:** the form used both directly and by the CRM.
- [ ] **Step 3:** `npx vitest run && npx tsc --noEmit && npm run lint`. Expected: PASS. Manual check: create a family with two siblings and an opening balance of $150.
- [ ] **Step 4:** Commit: `feat(office): families and students`.

---

### Task 11: Classes, enrolments and lessons

**Files:**
- Create: `app/office/classes/page.tsx`, `app/office/classes/new/page.tsx`, `app/office/classes/[id]/page.tsx`, `app/office/classes/actions.ts`, `app/office/lessons/actions.ts`, `lib/office/data/classes.ts`, `lib/office/data/lessons.ts`, `tests/office/time.test.ts`
- Modify: `lib/office/time.ts`, `lib/office/validation.ts`, `tests/office/validation.test.ts`

**Interfaces:**
- Consumes: `sync_class_lessons`, from Task 4.
- Produces `insertOneOffLesson(supabase, input: { tutorId: string; startsAt: string; durationMinutes: number; mode: Mode; location?: string; gradefarmLink?: string; studentIds: string[]; isTrial: boolean }): Promise<string>` in `lib/office/data/lessons.ts`. It inserts the lesson and its `lesson_students`, and Task 13 reuses it.
- Produces in `app/office/classes/actions.ts` (every save calls `rpc('sync_class_lessons', { p_class_id })`):
  - `createClass(form): Promise<string>`, `updateClass(id, form)`, `archiveClass(id)`
  - `enrol(form)`, with `student_id`, `class_id`, `starts_on`, `pricing`, and the dollars field matching the pricing
  - `endEnrolment(id, ends_on)`
  - `setTermFee(enrolmentId, termId, dollars)`
- Produces in `app/office/lessons/actions.ts`:
  - `createOneOffLesson(form): Promise<string>`, which wraps `insertOneOffLesson`, with starts_at entered as Adelaide local time
  - `moveLesson(id, startsAtLocal)`, `coverLesson(id, tutorId)`, `cancelUpcoming(id)`

  `cancelUpcoming(id)` records the lesson as cancelled by TT, through `record_lesson`, for holiday weeks.
- Produces validation:
  - `classInput`: a one-off has no weekday or time, and a weekly class requires both. Duration is 15–300.
  - `enrolInput`: `per_lesson` requires a rate, `per_term` requires a term fee, and `hour_pack` requires neither.
  - `localDateTimeToIso(local: string): string`, with Adelaide `YYYY-MM-DDTHH:mm` converted to ISO UTC. It lives in `lib/office/time.ts`, tested in `tests/office/time.test.ts`: `'2027-04-04T16:00'` → `'2027-04-04T06:30:00.000Z'` (after DST ends, ACST +9:30), and `'2027-02-04T16:00'` → `'2027-02-04T05:30:00.000Z'` (ACDT +10:30).

- [ ] **Step 1:** Add the tests (`classInput`, `enrolInput`, `localDateTimeToIso`). Run them. Expected: FAIL.
- [ ] **Step 2:** Implement the actions and pages:
  - **Classes list:** tutor, schedule, mode, and enrolled count.
  - **Class page:** details form, enrolments (add with pricing, end, and per-term overrides), and the next 8 lessons with move, cover and cancel.
- [ ] **Step 3:** `npx vitest run && npx tsc --noEmit && npm run lint`. Expected: PASS. Manual check: a weekly group class with two students on different pricing types. Lessons appear. Ending one student's enrolment removes them from future lessons only.
- [ ] **Step 4:** Commit: `feat(office): classes, enrolments and lesson management`.

---

### Task 12: Calendar and recording lessons

**Files:**
- Create: `app/office/calendar/page.tsx`, `app/office/calendar/WeekGrid.tsx`, `app/office/lessons/[id]/page.tsx`, `app/office/lessons/RecordForm.tsx`, `lib/office/calendar-layout.ts`, `tests/office/calendar-layout.test.ts`
- Modify: `lib/office/data/lessons.ts` (add `listLessons(supabase, { from, to, tutorId?, studentId?, mode? })`)
- Modify: `lib/office/time.ts`, `app/office/lessons/actions.ts`

**Interfaces:**
- Produces in `lib/office/time.ts`: `weekRange(anyYmd: string): { from: string; to: string; days: string[] }`, with Monday-start Adelaide weeks.
- Produces in `lib/office/calendar-layout.ts`: `layoutDay(lessons: { id: string; startsAt: string; durationMinutes: number }[], dayStartHour = 7, slotMinutes = 30): { id: string; top: number; height: number; column: number; columns: number }[]`.
  - `top` and `height` are in slot units from `dayStartHour`.
  - Overlapping lessons share the width (`column` of `columns`).
- Produces the page `/office/calendar?week=YYYY-MM-DD&view=week|day&tutor=&student=&mode=`.
  - It calls `rpc('ensure_lessons_through', { p_until: <last day shown> })` before loading.
  - Admin sees all lessons, coloured by tutor, with the filters. A tutor sees their own and no filters.
  - Below 700px wide, it shows a day-by-day list instead of the grid, starting today.
- Produces `/office/lessons/[id]`:
  - time, class, tutor, students (via `tutor_lesson_roster`), mode, and location or GradeFarm link
  - a `RecordForm` with "Happened" (tick who's absent, optional notice time per absent student) or "Cancelled" (who cancelled, and when notice was given). The "Family" option is hidden for group lessons.
  - Admin also sees each student's charge, pay tutor, and an "Override" form.
- Produces these actions:
  - `recordLesson(id, form)`, which calls `rpc('record_lesson', …)`
  - `overrideFlags(id, form)`, admin only, which calls `rpc('override_lesson_flags', …)`

- [ ] **Step 1:** Write `calendar-layout.test.ts`:
  - a 4:00pm 60-minute lesson in Adelaide → `top` 18, `height` 2
  - two overlapping lessons → columns 0 and 1 of 2
  - `weekRange('2027-03-03')` → from `2027-03-01`, to `2027-03-07`
- [ ] **Step 2:** `npx vitest run tests/office/calendar-layout.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. `WeekGrid` is plain CSS grid, with no calendar library: 7 columns, 7am–9pm rows, and lessons absolutely positioned using `layoutDay`. Each lesson links to `/office/lessons/[id]`.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run lint`. Expected: PASS.
- [ ] **Step 5:** Manual check, done in a browser at 1280px and 375px:
  - As a tutor, only their own lessons show, with no money anywhere.
  - Record one lesson as happened with one absence.
  - As the admin, the flags show and the override works.
- [ ] **Step 6:** Commit: `feat(office): calendar and lesson recording`.

---

### Task 13: CRM board and website intake

**Files:**
- Create:
  - `app/office/enquiries/page.tsx`, `app/office/enquiries/Board.tsx`, `app/office/enquiries/[id]/page.tsx`, `app/office/enquiries/new/page.tsx`, `app/office/enquiries/actions.ts`
  - `app/api/enquiries/route.ts`
  - `lib/office/enquiry.ts`
  - `tests/office/enquiry.test.ts`
- Modify: `app/contact/page.tsx` (the form and `handleSubmit` only)

**Interfaces:**
- Produces in `lib/office/enquiry.ts`:
  - `enquiryFromForm(fd: FormData | Record<string, string>): { ok: true; value: EnquiryPayload } | { ok: false; reason: 'honeypot' | 'invalid' }`. It maps the contact form's names: `name→parent_name`, `student_first_name`, `year→year_level`, `school`, `subject`, `state`, `email`, `phone`, `message`. A non-empty `company` field (the honeypot) gives `honeypot`.
  - `createRateLimiter(limit: number, windowMs: number): (key: string, now?: number) => boolean`, which is in-memory.
  - `sortForColumn(enquiries): Enquiry[]`, which sorts oldest `last_contacted_at ?? created_at` first.
- Produces `POST /api/enquiries`, which accepts form data or JSON.
  - Honeypot → `200 {ok:true}` without storing anything.
  - More than 5 per IP per 10 minutes → 429.
  - Invalid → 400.
  - Otherwise it calls `rpc('submit_enquiry')` with a client built from the publishable key and no user session, and returns 200.
  - Failures are logged with `console.error`, never with the payload's personal details.
- Produces the contact form changes:
  - an optional `<input name="student_first_name">` labelled "Student's First Name", in the same `form-group` style
  - a hidden `company` input (`tabIndex={-1}`, `autoComplete="off"`, visually hidden)
  - `handleSubmit` posts to Formspree and `/api/enquiries` with `Promise.allSettled`. It goes to `/contact/thank-you` if either returned ok, and shows the error state only if both fail.
- Produces these actions:
  - `addEnquiry(form)`, for manual entry with a source
  - `moveStage(id, stage)`
  - `addNote(id, body)`
  - `markNotProceeding(id, reason)`
  - `bookTrial(id, form)`: creates a `prospective` family and student from the card (unless already linked), links them to the card, creates a one-off `is_trial` lesson through `insertOneOffLesson`, and sets the stage to `trial_booked`
  - `enrol(id)`: creates or activates the family and student, sets the stage to `enrolled`, and redirects to the student's family page with the enrol form open

  Moving to `not_proceeding` sets a linked prospective family to `inactive`.
- The board has one column per stage, in spec order. Each card shows the student or parent name, year, subject, and days since last contact. Each card has a stage `<select>` (works on phones) and HTML5 drag between columns on wider screens. Moving to *Trial booked* or *Enrolled* opens those flows rather than just changing the stage.

- [ ] **Step 1:** Write `enquiry.test.ts`:
  - mapping the contact form's field names
  - the honeypot is detected
  - a missing email and phone is `invalid`
  - the rate limiter allows 5, blocks the 6th, and allows again after the window
  - `sortForColumn` puts never-contacted old cards first
- [ ] **Step 2:** `npx vitest run tests/office/enquiry.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the module, the route, the contact form change, the board, the card page (details, notes, flows) and the manual add page.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run lint && npm run build`. Expected: PASS.
- [ ] **Step 5:** Manual check: submit `/contact` locally and the card appears in *New enquiry*. Book a trial, and the lesson appears on the calendar. Enrol, and the family page opens. The marketing contact page looks the same apart from the new optional field.
- [ ] **Step 6:** Commit: `feat(office): CRM board and website enquiry intake`.

---

### Task 14: Family money (payments, hour packs, adjustments, balance)

**Files:**
- Create: `lib/office/data/money.ts`, `app/office/families/money-actions.ts`, `app/office/families/[id]/MoneyPanel.tsx`
- Modify: `app/office/families/[id]/page.tsx`, `app/office/families/page.tsx`, `lib/office/validation.ts`, `tests/office/validation.test.ts`

**Interfaces:**
- Produces `loadMoneyInput(supabase, today?: string): Promise<MoneyInput>`, which loads every table `MoneyInput` needs (admin only) plus `settings.gst_registered`.
- Produces these actions:
  - `recordPayment(familyId, form)`, with date, dollars, method, reference and note
  - `deletePayment(id)`
  - `sellHourPack(studentId, form)`, with date, hours, dollars and note. `is_carry_over` is a checkbox labelled "Carried over from before go-live".
  - `addAdjustment(familyId, form)`, with kind `charge` or `credit` and a positive dollar amount, stored signed
  - `deleteAdjustment(id)`
- Produces the family page Money panel: owing (large), hours left per hour-pack student, and the ledger (from `familyLedger`, newest first), with the record-payment, sell-pack and adjustment forms.
- Produces the families list: an "Owing" column, sortable by owing, highest first.

- [ ] **Step 1:** Add the validation tests (`paymentInput` rejects 0, `packInput` rejects 0 hours, `adjustmentInput` stores a credit as negative). Run them. Expected: FAIL.
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** `npx vitest run && npx tsc --noEmit && npm run lint`. Expected: PASS.
- [ ] **Step 4:** Manual check: a per-lesson family's owing goes up after a lesson is recorded and down after a payment. An hour pack's hours go down per lesson. The opening balance shows in the ledger.
- [ ] **Step 5:** Commit: `feat(office): family payments, hour packs, adjustments and balances`.

---

### Task 15: Expenses with receipts

**Files:**
- Create: `app/office/money/expenses/page.tsx`, `app/office/money/expenses/actions.ts`, `app/office/money/expenses/ReceiptInput.tsx`, `lib/office/receipt.ts`, `tests/office/receipt.test.ts`
- Modify: `lib/office/validation.ts`

**Interfaces:**
- Produces:
  - `receiptPath(expenseId: string, fileName: string): string`, giving `receipts/<expenseId>/<slug>.<ext>`
  - `fitWithin(w: number, h: number, max = 1600): { w: number; h: number }`, used by `ReceiptInput` to resize images in a canvas to JPEG at quality 0.8 before upload. PDFs upload unchanged, and the limit is 5 MB.
- Produces these actions:
  - `addExpense(form)`. It validates that GST is at most the amount, with a "GST included" helper button that fills in `round(amount/11)`. It inserts, then the client uploads the receipt to the `receipts` bucket with the browser client and calls `attachReceipt(id, path)`.
  - `deleteExpense(id)`, which removes the file too.
  - `receiptUrl(path)`, a signed URL valid for 60 seconds.
- Produces the Expenses page: a list filtered by month and category, with totals, and the add form.

- [ ] **Step 1:** Write `receipt.test.ts`:
  - `fitWithin(4000, 3000)` → `{w:1600,h:1200}`
  - `fitWithin(800, 600)` is unchanged
  - `receiptPath('e1','My Receipt.PDF')` → `receipts/e1/my-receipt.pdf`
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run lint`. Expected: PASS. Manual check: add an expense with a phone photo. The receipt opens, and a tutor account can't open the signed URL path directly.
- [ ] **Step 5:** Commit: `feat(office): expense log with private receipts`.

---

### Task 16: Dashboard, money overview, tutor pay and CSV export

**Files:**
- Create: `app/office/money/page.tsx`, `app/office/pay/page.tsx`, `app/api/office/export/route.ts`, `lib/office/csv.ts`, `lib/office/attention.ts`, `tests/office/csv.test.ts`, `tests/office/attention.test.ts`
- Modify: `app/office/page.tsx`

**Interfaces:**
- Produces `toCsv(rows: Record<string, string | number>[], columns: { key: string; header: string }[]): string`. It follows RFC 4180 quoting, uses CRLF, and writes cents as `1234.50`.
- Produces `needsAttention(input: MoneyInput & { settings: Settings; enquiries: Enquiry[]; now: string }): { unrecordedLessons: string[]; owingFamilies: { familyId: string; owingCents: number }[]; lowHours: { studentId: string; hours: number }[]; overdrawn: { studentId: string; hours: number }[]; staleEnquiries: string[] }`, where:
  - **unrecorded:** `status scheduled` and `starts_at + duration < now`
  - **low:** `0 ≤ hours ≤ low_hours_threshold`
  - **overdrawn:** `hours < 0`
  - **stale:** a stage in `new`, `contacted` or `trial_booked`, with `(last_contacted_at ?? created_at) < now - stale_enquiry_days`
- Produces the dashboard `/office` (admin), with the five attention lists linking to the right pages, plus this month's money in, money out, and net.
- Produces `/office/money?from=&to=&by=class|student|tutor|month` (admin):
  - the cash-by-month table (last 12 months by default)
  - the worth table (`worth()`)
  - links to Expenses and the CSV exports
- Produces `/office/pay?from=&to=&tutor=`. A tutor sees only themselves (the param is ignored), and admin picks any tutor. It shows the lessons, hours and pay (`tutorPay`, without on-costs).
- Produces `GET /api/office/export?type=payments|expenses|charges&from=&to=`, admin only (403 otherwise).
  - It returns `text/csv` with `Content-Disposition: attachment; filename="tt-<type>-<from>-<to>.csv"`.
  - **payments:** date, family, amount, GST, method, reference.
  - **expenses:** date, category, supplier, amount, GST, note.
  - **charges:** the ledger entries of every family, except payments: date, family, kind, label, amount, GST. GST is 0 when not registered.

- [ ] **Step 1:** Write the tests:
  - `csv.test.ts`: commas, quotes and newlines are quoted; a header row; cents formatted as `12.50`.
  - `attention.test.ts`: one case per list, including stale at exactly 7 days (not stale) and at 8 days (stale), and a lesson ending one minute ago (unrecorded).
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run lint && npm run build`. Expected: PASS. Manual check: the dashboard lists an unrecorded lesson, and the payments CSV opens correctly in a spreadsheet. A tutor gets 403 from `/api/office/export`.
- [ ] **Step 5:** Commit: `feat(office): dashboard, money overview, tutor pay and CSV export`.

---

### Task 17: Backups, test-data wipe and go-live

**Files:**
- Create: `.github/workflows/office-backup.yml`, `supabase/office-wipe-test-data.sql`
- Modify: `docs/office-setup.md`

**Interfaces:**
- Produces a workflow that runs `cron: '17 16 * * 0'` (Monday 2:47am Adelaide) and on `workflow_dispatch`. It:
  - installs `postgresql-client-17`
  - runs `pg_dump --no-owner "$OFFICE_DB_URL"`, piped through `gpg --batch --symmetric --cipher-algo AES256 --passphrase "$BACKUP_PASSPHRASE"`, to `tt-office-<date>.sql.gpg`
  - uploads it with `actions/upload-artifact`, `retention-days: 90`
  - fails if either secret is missing

  The repo is private, and the file is also encrypted.
- Produces `office-wipe-test-data.sql`, which truncates all TT data tables except `staff`, `staff_invites`, `tutor_rates`, `settings`, `expense_categories` and `terms`. It has a guard comment, and the owner runs it in the dashboard.
- Updates the setup doc with:
  - how to get the DB connection string (Dashboard → Connect → Session pooler)
  - adding the `OFFICE_DB_URL` and `BACKUP_PASSPHRASE` repo secrets
  - storing the passphrase somewhere safe, since without it backups can't be read
  - how to restore (`gpg -d … | psql`)
  - that receipts files aren't in the dump

- [ ] **Step 1:** Write the workflow and the wipe script. Validate the YAML with `python3 -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" .github/workflows/office-backup.yml`. Expected: no output, exit 0.
- [ ] **Step 2:** Run the wipe script against the local harness: add `supabase/tests/office/90_wipe.sql`, which seeds one row per table, then has the line `-- @include supabase/office-wipe-test-data.sql`, and asserts the kept tables keep their rows and the rest are empty. `npm run test:db`. Expected: PASS.
- [ ] **Step 3:** Commit: `chore(office): weekly encrypted backup and test-data wipe`.
- [ ] **Step 4:** Hand the owner the go-live checklist from `docs/office-setup.md`, then do a final full run: `npm test && npm run test:db && npx tsc --noEmit && npm run lint && npm run build`. Expected: all PASS.
