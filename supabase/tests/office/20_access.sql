-- Access rules: signup gate, row-level security, tutor roster, receipts bucket.

-- Signup gate: un-invited email is rejected (superuser, no role switch).
do $$ begin
  begin
    insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000ee01', 'stranger@example.com');
    raise exception 'gate: un-invited signup was allowed';
  exception when others then
    if sqlerrm <> 'signup refused' then raise; end if;
  end;
end $$;

insert into staff_invites (email, role, full_name) values
  ('Admin@Example.com', 'admin', 'Ada Admin'),
  ('t1@example.com', 'tutor', 'Tia One'),
  ('t2@example.com', 'tutor', 'Tom Two');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a0', 'admin@example.com'),
  ('00000000-0000-0000-0000-0000000000a1', 'T1@example.com'),
  ('00000000-0000-0000-0000-0000000000a2', 't2@example.com');

do $$ begin
  if (select count(*) from staff) <> 3 then raise exception 'gate: expected 3 staff rows'; end if;
  if not exists (select 1 from staff where id = '00000000-0000-0000-0000-0000000000a0'
      and role = 'admin' and full_name = 'Ada Admin') then
    raise exception 'gate: admin staff row wrong (case-insensitive match)';
  end if;
  if not exists (select 1 from staff where id = '00000000-0000-0000-0000-0000000000a1'
      and role = 'tutor' and full_name = 'Tia One') then
    raise exception 'gate: t1 staff row wrong';
  end if;
  if (select count(*) from staff_invites) <> 0 then raise exception 'gate: invites not deleted'; end if;
end $$;

-- Fixtures (as owner).
insert into families (id, parent_name, phone) values ('00000000-0000-0000-0000-0000000000f1', 'Pat Parent', '0400 111 222');
insert into students (id, family_id, first_name, last_name, year_level, subjects) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'Sam', 'Parent', '9', 'Maths'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000f1', 'Sue', 'Parent', '7', 'English');
insert into classes (id, name, tutor_id, duration_minutes, starts_on) values
  ('00000000-0000-0000-0000-0000000000c1', 'Maths', '00000000-0000-0000-0000-0000000000a1', 60, '2027-01-01'),
  ('00000000-0000-0000-0000-0000000000c2', 'English', '00000000-0000-0000-0000-0000000000a2', 60, '2027-01-01'),
  ('00000000-0000-0000-0000-0000000000c3', 'Shared', '00000000-0000-0000-0000-0000000000a2', 60, '2027-01-01');
insert into lessons (id, class_id, tutor_id, starts_at, duration_minutes) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', now(), 60),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a2', now(), 60),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000a1', now(), 60);
insert into lesson_students (lesson_id, student_id, attendance, charge) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000b1', 'present', true),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000b2', 'present', true);
insert into enrolments (student_id, class_id, starts_on, pricing, rate_cents)
  values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', '2027-01-01', 'per_lesson', 5000);
insert into hour_packs (student_id, sold_on, hours, price_cents)
  values ('00000000-0000-0000-0000-0000000000b1', '2027-01-01', 10, 50000);
insert into payments (family_id, received_on, amount_cents) values ('00000000-0000-0000-0000-0000000000f1', '2027-01-02', 1000);
insert into adjustments (family_id, on_date, kind, amount_cents) values ('00000000-0000-0000-0000-0000000000f1', '2027-01-02', 'charge', 500);
insert into expenses (spent_on, amount_cents, category_id) select '2027-01-03', 100, id from expense_categories limit 1;
insert into enquiries (source) values ('website');
insert into enquiry_notes (enquiry_id, body) select id, 'n' from enquiries;
insert into terms (name) values ('Term 1');
insert into enrolment_term_fees (enrolment_id, term_id, fee_cents) select e.id, t.id, 100 from enrolments e, terms t;
insert into tutor_rates (tutor_id, hourly_cents, effective_from) values
  ('00000000-0000-0000-0000-0000000000a1', 4000, '2027-01-01'),
  ('00000000-0000-0000-0000-0000000000a2', 4500, '2027-01-01');
insert into staff_invites (email, role, full_name) values ('later@example.com', 'tutor', 'Later');

-- Every table has RLS enabled.
do $$ declare t text; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity loop
    raise exception 'rls: not enabled on %', t;
  end loop;
end $$;

-- Tutor T1.
select office_test.login('00000000-0000-0000-0000-0000000000a1');

do $$ declare t text; n bigint; begin
  foreach t in array array['families','enquiries','enquiry_notes','payments','adjustments','expenses',
      'expense_categories','enrolments','enrolment_term_fees','hour_packs','lesson_students',
      'students','settings','terms','staff_invites'] loop
    execute format('select count(*) from %I', t) into n;
    if n <> 0 then raise exception 'tutor: sees % rows of %', n, t; end if;
  end loop;
  if (select count(*) from staff) <> 1 or (select id from staff) <> '00000000-0000-0000-0000-0000000000a1' then
    raise exception 'tutor: staff should show own row only';
  end if;
  if (select count(*) from tutor_rates) <> 1 or (select hourly_cents from tutor_rates) <> 4000 then
    raise exception 'tutor: tutor_rates should show own row only';
  end if;
  if (select count(*) from lessons) <> 2 then raise exception 'tutor: should see exactly own 2 lessons'; end if;
  if exists (select 1 from lessons where tutor_id <> '00000000-0000-0000-0000-0000000000a1') then
    raise exception 'tutor: sees another tutor''s lesson';
  end if;
  -- classes: own class, plus class c3 (tutor a2) containing T1's lesson d3; not c2.
  if (select count(*) from classes) <> 2
     or exists (select 1 from classes where id = '00000000-0000-0000-0000-0000000000c2') then
    raise exception 'tutor: classes visibility wrong';
  end if;
end $$;

do $$ declare n int; begin
  update lessons set status = 'cancelled' where id = '00000000-0000-0000-0000-0000000000d1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'tutor: updated a lesson'; end if;
  begin
    insert into lessons (class_id, tutor_id, starts_at, duration_minutes)
      values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', now(), 60);
    raise exception 'tutor: inserted a lesson';
  exception when insufficient_privilege then null; when others then
    if sqlerrm not like 'new row violates row-level security%' then raise; end if;
  end;
  delete from lessons;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'tutor: deleted lessons'; end if;
  update staff set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'tutor: updated own staff row'; end if;
  if public.is_admin() then raise exception 'tutor: is_admin true'; end if;
  if not public.is_staff() then raise exception 'tutor: is_staff false'; end if;
end $$;

do $$ declare r record; n int := 0; begin
  for r in select * from tutor_lesson_roster(array[
      '00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000d2']::uuid[]) loop
    n := n + 1;
    if r.lesson_id <> '00000000-0000-0000-0000-0000000000d1' or r.first_name <> 'Sam'
       or r.parent_phone <> '0400 111 222' or r.attendance <> 'present' or r.subjects <> 'Maths'
       or r.year_level <> '9' or r.last_name <> 'Parent' then
      raise exception 'roster: wrong row for tutor';
    end if;
  end loop;
  if n <> 1 then raise exception 'roster: tutor expected 1 row, got %', n; end if;
  if exists (select 1 from information_schema.parameters where specific_schema = 'public'
      and specific_name like 'tutor_lesson_roster%' and parameter_name = 'charge') then
    raise exception 'roster: exposes charge';
  end if;
end $$;
reset role;

-- Tutor T2 sees none of T1's roster.
select office_test.login('00000000-0000-0000-0000-0000000000a2');
do $$ begin
  if (select count(*) from tutor_lesson_roster(array['00000000-0000-0000-0000-0000000000d1']::uuid[])) <> 0 then
    raise exception 'roster: T2 sees T1 lesson';
  end if;
  if (select count(*) from tutor_lesson_roster(array['00000000-0000-0000-0000-0000000000d2']::uuid[])) <> 1 then
    raise exception 'roster: T2 misses own lesson';
  end if;
end $$;
reset role;

-- Anon: nothing.
select office_test.as_anon();
do $$ declare t text; n bigint; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' loop
    begin
      execute format('select count(*) from public.%I', t) into n;
      if n <> 0 then raise exception 'anon: sees % rows of %', n, t; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform public.is_admin();
    raise exception 'anon: can execute is_admin';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.tutor_lesson_roster(array[]::uuid[]);
    raise exception 'anon: can execute roster';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Admin sees everything.
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ declare t text; n bigint; begin
  foreach t in array array['families','enquiries','enquiry_notes','payments','adjustments','expenses',
      'expense_categories','enrolments','enrolment_term_fees','hour_packs','lesson_students',
      'students','settings','terms','staff_invites','classes'] loop
    execute format('select count(*) from %I', t) into n;
    if n < 1 then raise exception 'admin: sees nothing in %', t; end if;
  end loop;
  if (select count(*) from staff) <> 3 then raise exception 'admin: staff'; end if;
  if (select count(*) from tutor_rates) <> 2 then raise exception 'admin: tutor_rates'; end if;
  if (select count(*) from lessons) <> 3 then raise exception 'admin: lessons'; end if;
  if (select count(*) from tutor_lesson_roster(array[
      '00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000d2']::uuid[])) <> 2 then
    raise exception 'admin: roster should return all';
  end if;
  update families set notes = 'x';
  if not found then raise exception 'admin: cannot write'; end if;
end $$;

-- Receipts bucket: exists, private, admin-only.
reset role;
do $$ begin
  if not exists (select 1 from storage.buckets where id = 'receipts' and public = false) then
    raise exception 'bucket: receipts missing or public';
  end if;
end $$;
insert into storage.objects (bucket_id, name) values ('receipts', 'r1.pdf');
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if (select count(*) from storage.objects where bucket_id = 'receipts') <> 0 then
    raise exception 'bucket: tutor sees receipts';
  end if;
end $$;
reset role;
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  if (select count(*) from storage.objects where bucket_id = 'receipts') <> 1 then
    raise exception 'bucket: admin cannot see receipts';
  end if;
end $$;
reset role;

-- Deactivated users lose access (R8).
update staff set active = false where id = '00000000-0000-0000-0000-0000000000a1';
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if public.is_staff() then raise exception 'inactive: is_staff true'; end if;
  if (select count(*) from tutor_lesson_roster(array['00000000-0000-0000-0000-0000000000d1']::uuid[])) <> 0 then
    raise exception 'inactive: roster rows';
  end if;
  if (select count(*) from lessons) <> 0 then raise exception 'inactive: lessons'; end if;
  if (select count(*) from classes) <> 0 then raise exception 'inactive: classes'; end if;
  if (select count(*) from tutor_rates) <> 0 then raise exception 'inactive: tutor_rates'; end if;
  if (select count(*) from staff) <> 0 then raise exception 'inactive: staff'; end if;
end $$;
reset role;
update staff set active = false where id = '00000000-0000-0000-0000-0000000000a0';
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  if public.is_admin() then raise exception 'inactive: is_admin true'; end if;
  if (select count(*) from families) <> 0 then raise exception 'inactive: admin sees families'; end if;
end $$;
reset role;

-- No leftover table privileges beyond DML for authenticated.
do $$ declare t text; p text; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' loop
    foreach p in array array['TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('authenticated', 'public.' || quote_ident(t), p) then
        raise exception 'privs: authenticated has % on %', p, t;
      end if;
    end loop;
  end loop;
end $$;

-- Receipts bucket is private, capped at 5 MB, and limited to JPEG/PDF.
do $$ begin
  if not exists (
    select 1 from storage.buckets
    where id = 'receipts' and public = false and file_size_limit = 5242880
      and allowed_mime_types = array['image/jpeg','application/pdf']
  ) then raise exception 'receipts bucket limits missing'; end if;
end $$;
