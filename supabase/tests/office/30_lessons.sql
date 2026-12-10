-- Lesson generation and student sync. All times use p_now so the 2027 dates never rot.

insert into staff_invites (email, role, full_name) values
  ('admin@example.com', 'admin', 'Ada Admin'),
  ('t1@example.com', 'tutor', 'Tia One');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a0', 'admin@example.com'),
  ('00000000-0000-0000-0000-0000000000a1', 't1@example.com');

insert into families (id, parent_name) values ('00000000-0000-0000-0000-0000000000f1', 'Pat Parent');
insert into students (id, family_id, first_name) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'Sam');

-- weekday 4 = Thursday
insert into classes (id, name, tutor_id, mode, weekday, start_time, duration_minutes, starts_on, ends_on) values
  ('00000000-0000-0000-0000-0000000000c1', 'Weekly', '00000000-0000-0000-0000-0000000000a1', 'online', 4, '16:00', 60, '2027-02-04', '2027-03-04'),
  ('00000000-0000-0000-0000-0000000000c2', 'Dst', '00000000-0000-0000-0000-0000000000a1', 'online', 4, '16:00', 60, '2027-04-01', '2027-04-15'),
  ('00000000-0000-0000-0000-0000000000c3', 'Resched', '00000000-0000-0000-0000-0000000000a1', 'in_person', 4, '16:00', 60, '2027-02-04', '2027-03-18'),
  ('00000000-0000-0000-0000-0000000000c4', 'Enrol', '00000000-0000-0000-0000-0000000000a1', 'online', 4, '16:00', 60, '2027-02-04', '2027-03-04'),
  ('00000000-0000-0000-0000-0000000000c7', 'PastEnrol', '00000000-0000-0000-0000-0000000000a1', 'online', 4, '16:00', 60, '2027-02-04', '2027-03-04'),
  ('00000000-0000-0000-0000-0000000000c5', 'Tutor', '00000000-0000-0000-0000-0000000000a1', 'online', 4, '16:00', 60, '2027-02-04', '2027-03-18'),
  ('00000000-0000-0000-0000-0000000000c6', 'Open', '00000000-0000-0000-0000-0000000000a1', 'online', 4, '16:00', 60, '2027-02-04', null);

select office_test.login('00000000-0000-0000-0000-0000000000a0');

-- weekly_generation
do $$ declare n int; begin
  n := public.sync_class_lessons('00000000-0000-0000-0000-0000000000c1', null, '2027-01-01 00:00+10:30');
  if n <> 5 then raise exception 'weekly_generation: returned %', n; end if;
  if (select count(*) from lessons where class_id = '00000000-0000-0000-0000-0000000000c1') <> 5 then
    raise exception 'weekly_generation: expected 5 lessons';
  end if;
  if exists (select 1 from lessons where class_id = '00000000-0000-0000-0000-0000000000c1'
      and (tutor_id <> '00000000-0000-0000-0000-0000000000a1' or duration_minutes <> 60 or mode <> 'online'
           or starts_at <> scheduled_for)) then
    raise exception 'weekly_generation: fields not copied';
  end if;
end $$;

-- dst_keeps_local_time
do $$ declare n int; begin
  n := public.sync_class_lessons('00000000-0000-0000-0000-0000000000c2', null, '2027-01-01 00:00+10:30');
  if n <> 3 then raise exception 'dst: expected 3, got %', n; end if;
  if exists (select 1 from lessons where class_id = '00000000-0000-0000-0000-0000000000c2'
      and (starts_at at time zone 'Australia/Adelaide')::time <> '16:00') then
    raise exception 'dst: local time drifted';
  end if;
  if (select count(distinct (starts_at at time zone 'UTC')::time) from lessons where class_id = '00000000-0000-0000-0000-0000000000c2') < 2 then
    raise exception 'dst: expected UTC time to shift across the change';
  end if;
end $$;

-- ensure_is_idempotent
do $$ declare n int; c int; begin
  c := (select count(*) from lessons where class_id = '00000000-0000-0000-0000-0000000000c1');
  n := public.sync_class_lessons('00000000-0000-0000-0000-0000000000c1', null, '2027-01-01 00:00+10:30');
  if n <> 0 then raise exception 'idempotent: second run inserted %', n; end if;
  if (select count(*) from lessons where class_id = '00000000-0000-0000-0000-0000000000c1') <> c then
    raise exception 'idempotent: count changed';
  end if;
end $$;

-- reschedule_keeps_recorded_and_moved
do $$ declare t timestamptz; begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c3', null, '2027-01-01 00:00+10:30');
  if (select count(*) from lessons where class_id = '00000000-0000-0000-0000-0000000000c3') <> 7 then
    raise exception 'resched: expected 7 initial lessons';
  end if;
end $$;
reset role;
update lessons set status = 'happened', recorded_at = '2027-02-11 18:00+10:30'
  where class_id = '00000000-0000-0000-0000-0000000000c3' and scheduled_for = '2027-02-11 16:00+10:30';
update lessons set starts_at = scheduled_for + interval '1 day'
  where class_id = '00000000-0000-0000-0000-0000000000c3' and scheduled_for = '2027-02-18 16:00+10:30';
update classes set weekday = 5 where id = '00000000-0000-0000-0000-0000000000c3';
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c3', null, '2027-02-10 00:00+10:30');
  if not exists (select 1 from lessons where class_id = '00000000-0000-0000-0000-0000000000c3'
      and scheduled_for = '2027-02-11 16:00+10:30' and status = 'happened') then
    raise exception 'resched: recorded lesson lost';
  end if;
  if not exists (select 1 from lessons where class_id = '00000000-0000-0000-0000-0000000000c3'
      and scheduled_for = '2027-02-18 16:00+10:30') then
    raise exception 'resched: moved lesson lost';
  end if;
  if exists (select 1 from lessons where class_id = '00000000-0000-0000-0000-0000000000c3'
      and extract(dow from scheduled_for at time zone 'Australia/Adelaide') = 4
      and scheduled_for > '2027-02-10 00:00+10:30'
      and scheduled_for not in ('2027-02-11 16:00+10:30', '2027-02-18 16:00+10:30')) then
    raise exception 'resched: other future Thursday lessons survive';
  end if;
  if (select count(*) from lessons where class_id = '00000000-0000-0000-0000-0000000000c3'
      and extract(dow from scheduled_for at time zone 'Australia/Adelaide') = 5) <> 5 then
    raise exception 'resched: expected 5 Friday lessons';
  end if;
end $$;

-- enrolment_end_keeps_history
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c4', null, '2027-01-01 00:00+10:30');
end $$;
reset role;
insert into enrolments (student_id, class_id, starts_on)
  values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c4', '2027-01-01');
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c4', null, '2027-01-01 00:00+10:30');
  if (select count(*) from lesson_students ls join lessons l on l.id = ls.lesson_id
      where l.class_id = '00000000-0000-0000-0000-0000000000c4') <> 5 then
    raise exception 'enrol: expected student on all 5 lessons';
  end if;
end $$;
reset role;
update lessons set status = 'happened', recorded_at = '2027-02-04 18:00+10:30'
  where class_id = '00000000-0000-0000-0000-0000000000c4' and scheduled_for = '2027-02-04 16:00+10:30';
update enrolments set ends_on = '2027-02-09' where class_id = '00000000-0000-0000-0000-0000000000c4';
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c4', null, '2027-02-10 00:00+10:30');
  if (select count(*) from lesson_students ls join lessons l on l.id = ls.lesson_id
      where l.class_id = '00000000-0000-0000-0000-0000000000c4') <> 1 then
    raise exception 'enrol: expected only the recorded lesson to keep the student';
  end if;
  if not exists (select 1 from lesson_students ls join lessons l on l.id = ls.lesson_id
      where l.class_id = '00000000-0000-0000-0000-0000000000c4' and l.recorded_at is not null) then
    raise exception 'enrol: recorded lesson lost the student';
  end if;
end $$;

-- past_unrecorded_keeps_students
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c7', null, '2027-01-01 00:00+10:30');
end $$;
reset role;
insert into enrolments (student_id, class_id, starts_on)
  values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c7', '2027-01-01');
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c7', null, '2027-01-01 00:00+10:30');
end $$;
reset role;
update enrolments set ends_on = '2027-02-09' where class_id = '00000000-0000-0000-0000-0000000000c7';
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c7', null, '2027-02-18 00:00+10:30');
  if not exists (select 1 from lesson_students ls join lessons l on l.id = ls.lesson_id
      where l.class_id = '00000000-0000-0000-0000-0000000000c7' and l.scheduled_for = '2027-02-11 16:00+10:30') then
    raise exception 'past: past unrecorded lesson lost the student';
  end if;
  if exists (select 1 from lesson_students ls join lessons l on l.id = ls.lesson_id
      where l.class_id = '00000000-0000-0000-0000-0000000000c7' and l.scheduled_for >= '2027-02-18 16:00+10:30') then
    raise exception 'past: future lessons kept the student';
  end if;
end $$;

-- tutor_cannot_delete
do $$ begin
  perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c5', null, '2027-01-01 00:00+10:30');
end $$;
reset role;
update classes set weekday = 5 where id = '00000000-0000-0000-0000-0000000000c5';
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  begin
    perform public.sync_class_lessons('00000000-0000-0000-0000-0000000000c5', null, '2027-01-01 00:00+10:30');
    raise exception 'tutor: sync allowed';
  exception when others then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
  perform public.ensure_lessons_through('2027-03-31', '2027-01-01 00:00+10:30');
  if (select count(*) from lessons where class_id = '00000000-0000-0000-0000-0000000000c5'
      and extract(dow from scheduled_for at time zone 'Australia/Adelaide') = 4) <> 7 then
    raise exception 'tutor: ensure deleted old lessons';
  end if;
  if (select count(*) from lessons where class_id = '00000000-0000-0000-0000-0000000000c5'
      and extract(dow from scheduled_for at time zone 'Australia/Adelaide') = 5) <> 6 then
    raise exception 'tutor: ensure did not insert Friday lessons';
  end if;
end $$;
-- horizon is clamped for tutors
do $$ begin
  perform public.ensure_lessons_through('2099-01-01', '2027-01-01 00:00+10:30');
  if not exists (select 1 from lessons where class_id = '00000000-0000-0000-0000-0000000000c6') then
    raise exception 'horizon: nothing generated';
  end if;
  if exists (select 1 from lessons where (scheduled_for at time zone 'Australia/Adelaide')::date > date '2028-01-01') then
    raise exception 'horizon: lesson beyond today + 365';
  end if;
end $$;
select office_test.as_anon();
do $$ begin
  begin
    perform public.ensure_lessons_through('2027-03-31');
    raise exception 'anon: ensure allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
