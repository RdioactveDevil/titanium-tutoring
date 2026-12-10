-- Wipe script: clears the 13 data tables and test logins, keeps the rest.
-- The included script has its own begin/commit, which commits the harness's
-- transaction. This file runs last, so nothing later depends on a clean rollback.

-- Staff: one test login (.invalid) and one real-looking one. Invites are consumed
-- by the signup gate, so invite first, sign up, then add fresh invites.
insert into staff_invites (email, role, full_name) values
  ('tutor@tt-office.invalid', 'tutor', 'Test Tutor'),
  ('real@example.com', 'tutor', 'Real Tutor');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000090a1', 'tutor@tt-office.invalid'),
  ('00000000-0000-0000-0000-0000000090a2', 'real@example.com');
insert into staff_invites (email, role, full_name) values
  ('invite@tt-office.invalid', 'tutor', 'Test Invite'),
  ('invite@example.com', 'tutor', 'Real Invite');
insert into tutor_rates (tutor_id, hourly_cents, effective_from) values
  ('00000000-0000-0000-0000-0000000090a1', 4000, '2027-01-01'),
  ('00000000-0000-0000-0000-0000000090a2', 4500, '2027-01-01');

-- Data tables: one row each.
insert into families (id, parent_name) values ('00000000-0000-0000-0000-0000000090f1', 'Pat Parent');
insert into students (id, family_id, first_name) values
  ('00000000-0000-0000-0000-0000000090b1', '00000000-0000-0000-0000-0000000090f1', 'Sam');
insert into enquiries (source) values ('website');
insert into enquiry_notes (enquiry_id, body) select id, 'n' from enquiries;
insert into classes (id, name, tutor_id, duration_minutes, starts_on) values
  ('00000000-0000-0000-0000-0000000090c1', 'Maths', '00000000-0000-0000-0000-0000000090a2', 60, '2027-01-01');
insert into enrolments (id, student_id, class_id, starts_on, pricing, rate_cents) values
  ('00000000-0000-0000-0000-0000000090e1', '00000000-0000-0000-0000-0000000090b1',
   '00000000-0000-0000-0000-0000000090c1', '2027-01-01', 'per_lesson', 5000);
insert into terms (name) values ('Wipe Term');
insert into enrolment_term_fees (enrolment_id, term_id, fee_cents)
  select '00000000-0000-0000-0000-0000000090e1', id, 100 from terms where name = 'Wipe Term';
insert into lessons (id, class_id, tutor_id, starts_at, duration_minutes) values
  ('00000000-0000-0000-0000-0000000090d1', '00000000-0000-0000-0000-0000000090c1',
   '00000000-0000-0000-0000-0000000090a2', now(), 60);
insert into lesson_students (lesson_id, student_id, attendance, charge) values
  ('00000000-0000-0000-0000-0000000090d1', '00000000-0000-0000-0000-0000000090b1', 'present', true);
insert into hour_packs (student_id, sold_on, hours, price_cents) values
  ('00000000-0000-0000-0000-0000000090b1', '2027-01-01', 10, 50000);
insert into payments (family_id, received_on, amount_cents) values ('00000000-0000-0000-0000-0000000090f1', '2027-01-02', 1000);
insert into adjustments (family_id, on_date, kind, amount_cents) values ('00000000-0000-0000-0000-0000000090f1', '2027-01-02', 'charge', 500);
insert into expenses (spent_on, amount_cents, category_id) select '2027-01-03', 100, id from expense_categories limit 1;

-- Sanity: every data table is seeded, so "empty after" proves the wipe did it.
do $$
declare t text; n bigint;
begin
  foreach t in array array['enquiry_notes','enquiries','lesson_students','lessons','enrolment_term_fees',
    'enrolments','classes','hour_packs','payments','adjustments','expenses','students','families'] loop
    execute format('select count(*) from %I', t) into n;
    if n = 0 then raise exception 'wipe: % was not seeded', t; end if;
  end loop;
end $$;

-- @include supabase/office-wipe-test-data.sql

do $$
declare t text; n bigint;
begin
  foreach t in array array['enquiry_notes','enquiries','lesson_students','lessons','enrolment_term_fees',
    'enrolments','classes','hour_packs','payments','adjustments','expenses','students','families'] loop
    execute format('select count(*) from %I', t) into n;
    if n <> 0 then raise exception 'wipe: % still has % rows', t, n; end if;
  end loop;

  if (select count(*) from settings) <> 1 then raise exception 'wipe: settings changed'; end if;
  if (select count(*) from expense_categories) <> 6 then raise exception 'wipe: expense_categories changed'; end if;
  if not exists (select 1 from terms where name = 'Wipe Term') then raise exception 'wipe: terms lost'; end if;

  if not exists (select 1 from staff where email = 'real@example.com') then raise exception 'wipe: real staff lost'; end if;
  if not exists (select 1 from staff_invites where email = 'invite@example.com') then raise exception 'wipe: real invite lost'; end if;
  if not exists (select 1 from tutor_rates where tutor_id = '00000000-0000-0000-0000-0000000090a2') then
    raise exception 'wipe: real tutor rate lost';
  end if;

  if exists (select 1 from auth.users where email like '%@tt-office.invalid') then raise exception 'wipe: test user remains'; end if;
  if exists (select 1 from staff where email like '%@tt-office.invalid') then raise exception 'wipe: test staff remains'; end if;
  if exists (select 1 from staff_invites where email like '%@tt-office.invalid') then raise exception 'wipe: test invite remains'; end if;
  if exists (select 1 from tutor_rates where tutor_id = '00000000-0000-0000-0000-0000000090a1') then
    raise exception 'wipe: test tutor rate remains';
  end if;
end $$;
