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
