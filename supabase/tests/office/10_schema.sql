-- Schema constraints and seed data.

do $$ begin
  if (select count(*) from settings) <> 1 then
    raise exception 'settings: expected exactly one row';
  end if;
  if not exists (select 1 from settings where id = 1 and notice_hours = 24
      and low_hours_threshold = 2 and stale_enquiry_days = 7 and gst_registered = false) then
    raise exception 'settings: defaults are wrong';
  end if;
end $$;

do $$ begin
  if (select count(*) from expense_categories
      where name in ('Tutor pay','Rent','Advertising','Software','Resources','Other')) <> 6 then
    raise exception 'categories: six seeded categories missing';
  end if;
end $$;

-- The signup gate (later migration) creates the staff row from the invite.
insert into staff_invites (email, role, full_name) values ('tutor@example.com', 'tutor', 'Test Tutor');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'tutor@example.com');
insert into families (id, parent_name) values ('00000000-0000-0000-0000-0000000000f1', 'Pat Parent');
insert into students (id, family_id, first_name)
  values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'Sam');
insert into classes (id, name, tutor_id, weekday, start_time, duration_minutes, starts_on)
  values ('00000000-0000-0000-0000-0000000000c1', 'Maths', '00000000-0000-0000-0000-0000000000a1', 1, '16:00', 60, '2027-01-01');

do $$ begin
  begin
    insert into enrolments (student_id, class_id, starts_on, pricing, rate_cents)
      values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', '2027-01-01', 'per_lesson', null);
    raise exception 'per_lesson enrolment: expected failure with null rate';
  exception when check_violation then null;
  end;
end $$;

do $$ begin
  begin
    insert into adjustments (family_id, on_date, kind, amount_cents)
      values ('00000000-0000-0000-0000-0000000000f1', '2027-01-01', 'credit', 500);
    raise exception 'credit adjustment: expected failure with positive amount';
  exception when check_violation then null;
  end;
end $$;

insert into lessons (class_id, tutor_id, scheduled_for, starts_at, duration_minutes)
  values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1',
          '2027-01-04 16:00+10:30', '2027-01-04 16:00+10:30', 60);

do $$ begin
  begin
    insert into lessons (class_id, tutor_id, scheduled_for, starts_at, duration_minutes)
      values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1',
              '2027-01-04 16:00+10:30', '2027-01-04 16:00+10:30', 60);
    raise exception 'duplicate lesson: expected unique failure';
  exception when unique_violation then null;
  end;
end $$;

do $$ begin
  begin
    insert into classes (name, tutor_id, weekday, start_time, duration_minutes, starts_on)
      values ('Bad', '00000000-0000-0000-0000-0000000000a1', 2, null, 60, '2027-01-01');
    raise exception 'class weekday without time: expected failure';
  exception when check_violation then null;
  end;
end $$;
