-- Recording lessons: charge/pay rules from the spec table.
insert into staff_invites (email, role, full_name) values
  ('admin@example.com', 'admin', 'Ada Admin'),
  ('t1@example.com', 'tutor', 'Tia One'),
  ('t2@example.com', 'tutor', 'Tom Two'),
  ('t3@example.com', 'tutor', 'Tess Three');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a0', 'admin@example.com'),
  ('00000000-0000-0000-0000-0000000000a1', 't1@example.com'),
  ('00000000-0000-0000-0000-0000000000a2', 't2@example.com'),
  ('00000000-0000-0000-0000-0000000000a3', 't3@example.com');

insert into families (id, parent_name) values ('00000000-0000-0000-0000-0000000000f1', 'Pat Parent');
insert into students (id, family_id, first_name) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'Sam'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000f1', 'Sue');
insert into classes (id, name, kind, tutor_id, duration_minutes, starts_on) values
  ('00000000-0000-0000-0000-0000000000c1', 'One', 'one_to_one', '00000000-0000-0000-0000-0000000000a1', 60, '2027-01-01'),
  ('00000000-0000-0000-0000-0000000000c2', 'Group', 'group', '00000000-0000-0000-0000-0000000000a1', 60, '2027-01-01'),
  ('00000000-0000-0000-0000-0000000000c3', 'Three', 'one_to_one', '00000000-0000-0000-0000-0000000000a3', 60, '2027-01-01');

-- lessons 01..12 for tutor 1 (starts 2026-03-02 10:00 Adelaide, in the past: only started lessons can be marked happened); 10 is a trial with no class; 09 is group
insert into lessons (id, class_id, tutor_id, starts_at, duration_minutes, is_trial)
select ('00000000-0000-0000-0000-0000000001' || lpad(n::text, 2, '0'))::uuid,
       case when n = 10 then null when n = 9 then '00000000-0000-0000-0000-0000000000c2'::uuid
            else '00000000-0000-0000-0000-0000000000c1'::uuid end,
       '00000000-0000-0000-0000-0000000000a1', '2026-03-02 10:00+10:30', 60, n = 10
from generate_series(1, 12) n;
-- group lessons need distinct scheduled_for only when set; scheduled_for is null here.
insert into lesson_students (lesson_id, student_id)
select l.id, s.id from lessons l, students s
where s.id = '00000000-0000-0000-0000-0000000000b1' or (l.id = '00000000-0000-0000-0000-000000000109' and s.id = '00000000-0000-0000-0000-0000000000b2');
insert into lessons (id, class_id, tutor_id, starts_at, duration_minutes)
  values ('00000000-0000-0000-0000-000000000113', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000a3', '2026-03-02 10:00+10:30', 60);
insert into lesson_students (lesson_id, student_id) values
  ('00000000-0000-0000-0000-000000000113', '00000000-0000-0000-0000-0000000000b1');

select office_test.login('00000000-0000-0000-0000-0000000000a1');

-- present
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000101', 'happened');
  if not (select pay_tutor and recorded_by = '00000000-0000-0000-0000-0000000000a1' and recorded_at is not null
          from lessons where id = '00000000-0000-0000-0000-000000000101') then raise exception 'present: pay'; end if;
  if not (select charge and attendance = 'present' from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000101') then
    raise exception 'present: charge'; end if;
end $$;

-- absent_no_notice
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000102', 'happened',
    array['00000000-0000-0000-0000-0000000000b1']::uuid[]);
  if not (select charge and attendance = 'absent' from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000102') then
    raise exception 'absent_no_notice'; end if;
end $$;

-- absent_late_notice (23h)
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000103', 'happened',
    array['00000000-0000-0000-0000-0000000000b1']::uuid[],
    jsonb_build_object('00000000-0000-0000-0000-0000000000b1', timestamptz '2026-03-02 10:00+10:30' - interval '23 hours'));
  if not (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000103') then
    raise exception 'absent_late_notice'; end if;
end $$;

-- absent_enough_notice (25h)
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000104', 'happened',
    array['00000000-0000-0000-0000-0000000000b1']::uuid[],
    jsonb_build_object('00000000-0000-0000-0000-0000000000b1', timestamptz '2026-03-02 10:00+10:30' - interval '25 hours'));
  if (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000104') then
    raise exception 'absent_enough_notice: charged'; end if;
  if not (select pay_tutor from lessons where id = '00000000-0000-0000-0000-000000000104') then
    raise exception 'absent_enough_notice: pay'; end if;
end $$;

-- family_cancel_1to1_enough
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000105', 'cancelled', '{}', '{}', 'family',
    timestamptz '2026-03-02 10:00+10:30' - interval '25 hours');
  if (select pay_tutor from lessons where id = '00000000-0000-0000-0000-000000000105') then
    raise exception 'family_cancel_1to1_enough: pay'; end if;
  if (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000105') then
    raise exception 'family_cancel_1to1_enough: charge'; end if;
  if (select attendance from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000105') is not null then
    raise exception 'family_cancel_1to1_enough: attendance not cleared'; end if;
end $$;

-- family_cancel_1to1_late
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000106', 'cancelled', '{}', '{}', 'family',
    timestamptz '2026-03-02 10:00+10:30' - interval '23 hours');
  if not (select pay_tutor from lessons where id = '00000000-0000-0000-0000-000000000106') then
    raise exception 'family_cancel_1to1_late: pay'; end if;
  if not (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000106') then
    raise exception 'family_cancel_1to1_late: charge'; end if;
end $$;

-- tutor_cancel
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000107', 'cancelled', '{}', '{}', 'tutor');
  if (select pay_tutor from lessons where id = '00000000-0000-0000-0000-000000000107')
     or (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000107') then
    raise exception 'tutor_cancel'; end if;
  if (select notice_at from lessons where id = '00000000-0000-0000-0000-000000000107') is null then
    raise exception 'tutor_cancel: notice_at should default to now'; end if;
end $$;

-- tt_cancel
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000108', 'cancelled', '{}', '{}', 'tt');
  if (select pay_tutor from lessons where id = '00000000-0000-0000-0000-000000000108')
     or (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000108') then
    raise exception 'tt_cancel'; end if;
end $$;

-- group_family_cancel_raises
do $$ begin
  begin
    perform public.record_lesson('00000000-0000-0000-0000-000000000109', 'cancelled', '{}', '{}', 'family');
    raise exception 'group_family_cancel_raises: allowed';
  exception when others then
    if sqlerrm <> 'record absence instead' then raise; end if;
  end;
end $$;

-- trial_happened
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000110', 'happened');
  if not (select pay_tutor from lessons where id = '00000000-0000-0000-0000-000000000110') then
    raise exception 'trial_happened: pay'; end if;
  if (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000110') then
    raise exception 'trial_happened: charge'; end if;
end $$;

-- invalid arguments
do $$ begin
  begin perform public.record_lesson('00000000-0000-0000-0000-000000000111', 'scheduled'); raise exception 'bad status allowed';
  exception when others then if sqlerrm = 'bad status allowed' then raise; end if; end;
  begin perform public.record_lesson('00000000-0000-0000-0000-000000000111', 'cancelled', '{}', '{}', 'nobody'); raise exception 'bad cancelled_by allowed';
  exception when others then if sqlerrm = 'bad cancelled_by allowed' then raise; end if; end;
  begin perform public.record_lesson('00000000-0000-0000-0000-000000000111', 'cancelled'); raise exception 'missing cancelled_by allowed';
  exception when others then if sqlerrm = 'missing cancelled_by allowed' then raise; end if; end;
end $$;

-- other_tutor_forbidden
select office_test.login('00000000-0000-0000-0000-0000000000a2');
do $$ begin
  begin
    perform public.record_lesson('00000000-0000-0000-0000-000000000111', 'happened');
    raise exception 'other_tutor_forbidden: allowed';
  exception when others then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
end $$;
select office_test.as_anon();
do $$ begin
  begin
    perform public.record_lesson('00000000-0000-0000-0000-000000000111', 'happened');
    raise exception 'anon: allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- deactivated_tutor_forbidden
update staff set active = false where id = '00000000-0000-0000-0000-0000000000a3';
select office_test.login('00000000-0000-0000-0000-0000000000a3');
do $$ begin
  begin
    perform public.record_lesson('00000000-0000-0000-0000-000000000113', 'happened');
    raise exception 'deactivated_tutor_forbidden: allowed';
  exception when others then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
end $$;
reset role;

-- notice_setting_respected
update settings set notice_hours = 48 where id = 1;
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000111', 'happened',
    array['00000000-0000-0000-0000-0000000000b1']::uuid[],
    jsonb_build_object('00000000-0000-0000-0000-0000000000b1', timestamptz '2026-03-02 10:00+10:30' - interval '25 hours'));
  if not (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000111') then
    raise exception 'notice_setting_respected'; end if;
end $$;
reset role;
update settings set notice_hours = 24 where id = 1;

-- rerecord_keeps_admin_override
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  begin
    perform public.override_lesson_flags('00000000-0000-0000-0000-000000000112', false, '{}');
    raise exception 'override: tutor allowed';
  exception when others then if sqlerrm <> 'forbidden' then raise; end if; end;
end $$;
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  perform public.override_lesson_flags('00000000-0000-0000-0000-000000000112', false,
    jsonb_build_object('00000000-0000-0000-0000-0000000000b1', false));
end $$;
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  perform public.record_lesson('00000000-0000-0000-0000-000000000112', 'happened');
  if not (select flags_overridden and pay_tutor is false and status = 'happened' and recorded_at is not null
          from lessons where id = '00000000-0000-0000-0000-000000000112') then
    raise exception 'rerecord_keeps_admin_override: lesson'; end if;
  if (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000112')
     or (select attendance from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000112') <> 'present' then
    raise exception 'rerecord_keeps_admin_override: student'; end if;
end $$;
reset role;

-- roster_returns_notice: tutor sees notice_at (not money) for own lesson; never charge; other tutors see nothing
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ declare n timestamptz; begin
  select notice_at into n from public.tutor_lesson_roster(array['00000000-0000-0000-0000-000000000104']::uuid[]);
  if n is distinct from timestamptz '2026-03-02 10:00+10:30' - interval '25 hours' then
    raise exception 'roster_returns_notice: wrong notice_at %', n; end if;
  if exists (select 1 from information_schema.parameters where specific_schema = 'public'
      and specific_name like 'tutor_lesson_roster%' and parameter_name = 'charge') then
    raise exception 'roster_returns_notice: exposes charge'; end if;
  -- Re-save with no changes, resending the roster notice as the app does: charge and notice are unchanged.
  perform public.record_lesson('00000000-0000-0000-0000-000000000104', 'happened',
    array['00000000-0000-0000-0000-0000000000b1']::uuid[],
    jsonb_build_object('00000000-0000-0000-0000-0000000000b1', n));
end $$;
reset role;
select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  if (select charge from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000104')
     or (select notice_at from lesson_students where lesson_id = '00000000-0000-0000-0000-000000000104')
        is distinct from timestamptz '2026-03-02 10:00+10:30' - interval '25 hours' then
    raise exception 'roster_returns_notice: re-save changed charge/notice'; end if;
end $$;
reset role;
select office_test.login('00000000-0000-0000-0000-0000000000a2');
do $$ begin
  if (select count(*) from public.tutor_lesson_roster(array['00000000-0000-0000-0000-000000000104']::uuid[])) <> 0 then
    raise exception 'roster_returns_notice: other tutor sees roster'; end if;
end $$;
reset role;

-- M1: a lesson that hasn't started can't be marked happened; it can still be cancelled ahead.
reset role;
insert into lessons (id, class_id, tutor_id, starts_at, duration_minutes) values
  ('00000000-0000-0000-0000-000000000120', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', now() + interval '1 day', 60);
insert into lesson_students (lesson_id, student_id) values
  ('00000000-0000-0000-0000-000000000120', '00000000-0000-0000-0000-0000000000b1');
select office_test.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  begin
    perform public.record_lesson('00000000-0000-0000-0000-000000000120', 'happened');
    raise exception 'future lesson marked happened';
  exception when others then if sqlerrm <> 'lesson not started' then raise; end if; end;
  perform public.record_lesson('00000000-0000-0000-0000-000000000120', 'cancelled', '{}', '{}', 'tutor');
  if (select status from lessons where id = '00000000-0000-0000-0000-000000000120') <> 'cancelled' then
    raise exception 'future lesson could not be cancelled';
  end if;
end $$;
reset role;
