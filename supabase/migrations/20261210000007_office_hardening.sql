-- Titanium back office: final-review hardening.

-- C1. Signup gate ------------------------------------------------------------------
-- Staff rows are created (and the invite consumed) as soon as the auth user is inserted,
-- before the email is confirmed. A password chosen at that point may belong to someone who
-- guessed an invited address, and GoTrue never changes the password of an existing
-- unconfirmed user, so the guesser's password would survive the real person confirming.
-- So a new user never keeps a password: whoever owns the inbox gets in through the emailed
-- link and then sets a password at /office/set-password.
-- Refusing password-bearing inserts outright is not possible: GoTrue's OTP / magic-link
-- signup (signInWithOtp with shouldCreateUser) inserts the user with a random temporary
-- password hash, so it is indistinguishable here from a password signup.
-- Uninvited emails get one generic refusal, whatever was sent.
create or replace function public.office_check_invite() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null or not exists (
    select 1 from public.staff_invites where lower(email) = lower(new.email)
  ) then
    raise exception 'signup refused';
  end if;
  new.encrypted_password := '';
  return new;
end $$;

revoke execute on function public.office_check_invite() from public, anon, authenticated;

-- I1. Website enquiry intake ------------------------------------------------------------
-- submit_enquiry is callable by anyone holding the public key, bypassing the website route's
-- honeypot and per-IP limit. Cap each field (same limits as manual entry) and refuse when
-- more than 30 website enquiries arrived in the last 10 minutes, whoever sent them.
create index if not exists enquiries_website_created_at_idx
  on public.enquiries (created_at) where source = 'website';

create or replace function public.submit_enquiry(p jsonb) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  f record;
  v jsonb := '{}'::jsonb;
begin
  if (select count(*) from public.enquiries
       where source = 'website' and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'too many enquiries';
  end if;
  for f in select * from (values
      ('parent_name', 120), ('student_first_name', 80), ('year_level', 40), ('school', 120),
      ('subject', 200), ('state', 60), ('email', 200), ('phone', 40), ('message', 2000)) as t(k, n) loop
    v := v || jsonb_build_object(f.k, nullif(left(btrim(coalesce(p ->> f.k, '')), f.n), ''));
  end loop;
  if v ->> 'parent_name' is null or (v ->> 'email' is null and v ->> 'phone' is null) then
    raise exception 'invalid enquiry';
  end if;
  insert into public.enquiries (parent_name, student_first_name, year_level, school, subject,
                                state, email, phone, message, source, stage)
  values (v ->> 'parent_name', v ->> 'student_first_name', v ->> 'year_level', v ->> 'school',
          v ->> 'subject', v ->> 'state', v ->> 'email', v ->> 'phone', v ->> 'message',
          'website', 'new')
  returning id into v_id;
  return v_id;
end $$;

revoke execute on function public.submit_enquiry(jsonb) from public;
grant execute on function public.submit_enquiry(jsonb) to anon, authenticated;

-- I3. No overlapping enrolments --------------------------------------------------------------
-- A save that inserted the enrolment but failed to sync lessons used to say "save again",
-- which inserted a second enrolment and charged term fees twice. One student may hold only one
-- enrolment per class on any date. Before applying, check live data with:
--   select * from enrolments where ends_on < starts_on;
--   select a.id, b.id from enrolments a join enrolments b
--     on a.student_id = b.student_id and a.class_id = b.class_id and a.id < b.id
--    and daterange(a.starts_on, coalesce(a.ends_on, 'infinity'), '[]')
--     && daterange(b.starts_on, coalesce(b.ends_on, 'infinity'), '[]');
create extension if not exists btree_gist with schema extensions;

alter table public.enrolments
  add constraint enrolments_dates_check check (ends_on is null or ends_on >= starts_on);

alter table public.enrolments
  add constraint enrolments_no_overlap exclude using gist (
    student_id with =,
    class_id with =,
    daterange(starts_on, coalesce(ends_on, 'infinity'::date), '[]') with &&
  );

-- M1. Recording ------------------------------------------------------------------------------
-- A lesson can't be marked happened before it starts (cancelling ahead is still fine).
-- Otherwise identical to migration 4.
create or replace function public.record_lesson(
  p_lesson_id uuid,
  p_status text,
  p_absent uuid[] default '{}',
  p_absent_notice jsonb default '{}',
  p_cancelled_by text default null,
  p_notice_at timestamptz default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  l public.lessons%rowtype;
  v_kind text;
  v_window interval;
  v_notice timestamptz;
  v_enough boolean;
  v_pay boolean;
begin
  select * into l from public.lessons where id = p_lesson_id for update;
  if not found then raise exception 'lesson not found'; end if;
  if not (public.is_admin() or (l.tutor_id = auth.uid() and public.is_staff())) then
    raise exception 'forbidden';
  end if;
  if p_status not in ('happened', 'cancelled') then raise exception 'invalid status'; end if;
  if p_status = 'happened' and l.starts_at > now() then raise exception 'lesson not started'; end if;
  if p_status = 'cancelled' and p_cancelled_by is distinct from 'family'
     and p_cancelled_by is distinct from 'tutor' and p_cancelled_by is distinct from 'tt' then
    raise exception 'invalid cancelled_by';
  end if;

  select coalesce(c.kind, 'one_to_one') into v_kind
    from (select 1) x left join public.classes c on c.id = l.class_id;
  if p_status = 'cancelled' and p_cancelled_by = 'family' and v_kind = 'group' then
    raise exception 'record absence instead';
  end if;

  select make_interval(hours => notice_hours) into v_window from public.settings where id = 1;
  p_absent := coalesce(p_absent, '{}');
  p_absent_notice := coalesce(p_absent_notice, '{}'::jsonb);

  if p_status = 'happened' then
    update public.lessons
       set status = 'happened', cancelled_by = null, notice_at = null,
           recorded_by = auth.uid(), recorded_at = now()
     where id = l.id;

    update public.lesson_students ls
       set attendance = case when ls.student_id = any (p_absent) then 'absent' else 'present' end,
           -- By design a student missing from p_absent_notice gets a null notice: callers
           -- (including tutors correcting a record) always resend every absent student's notice.
           notice_at = case when ls.student_id = any (p_absent)
                            then (p_absent_notice ->> ls.student_id::text)::timestamptz end
     where ls.lesson_id = l.id;

    if not l.flags_overridden then
      update public.lessons set pay_tutor = true where id = l.id;
      update public.lesson_students ls
         set charge = case
           when l.is_trial then false
           when ls.attendance = 'present' then true
           when ls.notice_at is not null and l.starts_at - ls.notice_at >= v_window then false
           else true end
       where ls.lesson_id = l.id;
    end if;
  else
    v_notice := coalesce(p_notice_at, now());
    update public.lessons
       set status = 'cancelled', cancelled_by = p_cancelled_by, notice_at = v_notice,
           recorded_by = auth.uid(), recorded_at = now()
     where id = l.id;

    update public.lesson_students set attendance = null, notice_at = null where lesson_id = l.id;

    if not l.flags_overridden then
      if p_cancelled_by = 'family' then
        v_enough := l.starts_at - v_notice >= v_window;
        v_pay := not v_enough;
      else
        v_enough := true;
        v_pay := false;
      end if;
      update public.lessons set pay_tutor = v_pay where id = l.id;
      update public.lesson_students
         set charge = case when l.is_trial then false else not v_enough end
       where lesson_id = l.id;
    end if;
  end if;
end $$;

comment on function public.record_lesson(uuid, text, uuid[], jsonb, text, timestamptz) is
  'Records a lesson as happened (with absences) or cancelled and sets charge/pay flags. Refuses happened before starts_at. An absent student with no key in p_absent_notice gets a null notice by design: callers always resend every notice.';

revoke execute on function public.record_lesson(uuid, text, uuid[], jsonb, text, timestamptz) from public, anon;
grant execute on function public.record_lesson(uuid, text, uuid[], jsonb, text, timestamptz) to authenticated;
