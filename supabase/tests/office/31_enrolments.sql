-- I3: one student can't hold overlapping enrolments in the same class (a retried save can't double-charge).
insert into staff_invites (email, role, full_name) values ('tutor@tt-office.invalid', 'tutor', 'TEST Tutor');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000031a1', 'tutor@tt-office.invalid');
insert into families (id, parent_name) values ('00000000-0000-0000-0000-0000000031f1', 'TEST Family');
insert into students (id, family_id, first_name) values
  ('00000000-0000-0000-0000-0000000031b1', '00000000-0000-0000-0000-0000000031f1', 'TEST One'),
  ('00000000-0000-0000-0000-0000000031b2', '00000000-0000-0000-0000-0000000031f1', 'TEST Two');
insert into classes (id, name, tutor_id, duration_minutes, starts_on) values
  ('00000000-0000-0000-0000-0000000031c1', 'TEST Maths', '00000000-0000-0000-0000-0000000031a1', 60, '2027-01-01'),
  ('00000000-0000-0000-0000-0000000031c2', 'TEST English', '00000000-0000-0000-0000-0000000031a1', 60, '2027-01-01');

insert into enrolments (id, student_id, class_id, starts_on, ends_on, pricing, term_fee_cents) values
  ('00000000-0000-0000-0000-0000000031e1', '00000000-0000-0000-0000-0000000031b1', '00000000-0000-0000-0000-0000000031c1', '2027-01-01', '2027-02-28', 'per_term', 60000);
-- Fine: the day after the first ends, another student, another class.
insert into enrolments (student_id, class_id, starts_on, pricing, term_fee_cents) values
  ('00000000-0000-0000-0000-0000000031b1', '00000000-0000-0000-0000-0000000031c1', '2027-03-01', 'per_term', 60000),
  ('00000000-0000-0000-0000-0000000031b2', '00000000-0000-0000-0000-0000000031c1', '2027-01-01', 'per_term', 60000),
  ('00000000-0000-0000-0000-0000000031b1', '00000000-0000-0000-0000-0000000031c2', '2027-01-01', 'per_term', 60000);

do $$ begin
  -- A second open enrolment (the duplicate a retried save used to make).
  begin
    insert into enrolments (student_id, class_id, starts_on, pricing, term_fee_cents) values
      ('00000000-0000-0000-0000-0000000031b1', '00000000-0000-0000-0000-0000000031c1', '2027-03-01', 'per_term', 60000);
    raise exception 'overlap: duplicate open enrolment allowed';
  exception when exclusion_violation then null; end;
  -- Same-day boundary counts as overlap (ranges are inclusive).
  begin
    insert into enrolments (student_id, class_id, starts_on, ends_on, pricing, term_fee_cents) values
      ('00000000-0000-0000-0000-0000000031b2', '00000000-0000-0000-0000-0000000031c2', '2027-01-01', '2027-01-31', 'per_term', 1),
      ('00000000-0000-0000-0000-0000000031b2', '00000000-0000-0000-0000-0000000031c2', '2027-01-31', null, 'per_term', 1);
    raise exception 'overlap: same-day boundary allowed';
  exception when exclusion_violation then null; end;
  -- Extending an ended enrolment into the next one.
  begin
    update enrolments set ends_on = '2027-03-05' where id = '00000000-0000-0000-0000-0000000031e1';
    raise exception 'overlap: extended end date allowed';
  exception when exclusion_violation then null; end;
  -- An end date before the start is refused (it would make a term fee look owed).
  begin
    update enrolments set ends_on = '2026-12-31' where id = '00000000-0000-0000-0000-0000000031e1';
    raise exception 'dates: end before start allowed';
  exception when check_violation then null; end;
end $$;
