-- ============================================================================
-- WIPE TEST DATA  --  THIS CANNOT BE UNDONE
-- ============================================================================
-- Run this ONLY before go-live, or to clear test data. Take a backup first
-- (Actions -> Office backup -> Run workflow), and check you are in the right
-- Supabase project (titanium-tutoring-office).
--
-- DELETES: families, students, enquiries, enquiry notes, classes, enrolments,
--   term fees, lessons, lesson attendance, hour packs, payments, adjustments
--   and expenses. Also removes test logins whose email ends in
--   @tt-office.invalid (their staff rows and tutor rates go with them), and
--   any pending invites with such an email.
-- KEEPS: staff, staff invites, tutor rates, settings, expense categories and
--   terms (apart from the @tt-office.invalid test accounts above).
--
-- Receipt files are NOT removed by this script: Supabase does not allow
-- deleting storage files with SQL. Delete them in the dashboard
-- (Storage -> receipts).
-- ============================================================================

begin;

-- No CASCADE on purpose: if a kept table ever references one of these, this
-- fails with an error instead of silently emptying the kept table.
truncate table
  enquiry_notes,
  enquiries,
  lesson_students,
  lessons,
  enrolment_term_fees,
  enrolments,
  classes,
  hour_packs,
  payments,
  adjustments,
  expenses,
  students,
  families;

-- Test accounts (staff and tutor_rates rows cascade from auth.users).
delete from auth.users where email like '%@tt-office.invalid';
delete from staff_invites where email like '%@tt-office.invalid';

commit;
