-- Titanium back office: access rules (RLS), staff signup gate, tutor roster, receipts bucket.

-- Role helpers ---------------------------------------------------------------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.staff
    where id = auth.uid() and role = 'admin' and active
  )
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.staff
    where id = auth.uid() and active
  )
$$;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff() to authenticated;

-- Signup gate ------------------------------------------------------------------
create function public.office_check_invite() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.staff_invites where lower(email) = lower(new.email)
  ) then
    raise exception 'not invited';
  end if;
  return new;
end $$;

create function public.office_create_staff() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  inv public.staff_invites%rowtype;
begin
  select * into inv from public.staff_invites where lower(email) = lower(new.email);
  if found then
    insert into public.staff (id, role, full_name, email)
      values (new.id, inv.role, inv.full_name, new.email);
    delete from public.staff_invites where lower(email) = lower(new.email);
  end if;
  return new;
end $$;

revoke execute on function public.office_check_invite() from public, anon, authenticated;
revoke execute on function public.office_create_staff() from public, anon, authenticated;

create trigger office_check_invite before insert on auth.users
  for each row execute function public.office_check_invite();
create trigger office_create_staff after insert on auth.users
  for each row execute function public.office_create_staff();

-- Tutor roster (never exposes charge or any money) ---------------------------------
create function public.tutor_lesson_roster(p_lesson_ids uuid[])
returns table (
  lesson_id uuid, student_id uuid, first_name text, last_name text,
  year_level text, subjects text, parent_phone text, attendance text
)
language sql stable security definer set search_path = ''
as $$
  select ls.lesson_id, s.id, s.first_name, s.last_name, s.year_level, s.subjects,
         f.phone, ls.attendance
  from public.lesson_students ls
  join public.lessons l on l.id = ls.lesson_id
  join public.students s on s.id = ls.student_id
  join public.families f on f.id = s.family_id
  where ls.lesson_id = any (p_lesson_ids)
    and ((l.tutor_id = auth.uid() and public.is_staff()) or public.is_admin())
$$;

revoke execute on function public.tutor_lesson_roster(uuid[]) from public, anon;
grant execute on function public.tutor_lesson_roster(uuid[]) to authenticated;

-- Table privileges and RLS -----------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'staff','staff_invites','tutor_rates','settings','expense_categories','terms','families',
    'students','enquiries','enquiry_notes','classes','enrolments','enrolment_term_fees','lessons',
    'lesson_students','hour_packs','payments','adjustments','expenses'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      t);
  end loop;
end $$;

create policy tutor_select_own on public.staff
  for select to authenticated using (id = auth.uid() and public.is_staff());

create policy tutor_select_own on public.tutor_rates
  for select to authenticated using (tutor_id = auth.uid() and public.is_staff());

create policy tutor_select_own on public.lessons
  for select to authenticated using (tutor_id = auth.uid() and public.is_staff());

create policy tutor_select_own on public.classes
  for select to authenticated using (
    public.is_staff() and (
      tutor_id = auth.uid()
      or exists (
        select 1 from public.lessons l
        where l.class_id = classes.id and l.tutor_id = auth.uid()
      )
    )
  );

-- Receipts bucket (private, admin only) ------------------------------------------------
insert into storage.buckets (id, name, public)
  values ('receipts', 'receipts', false)
  on conflict (id) do nothing;

create policy receipts_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'receipts' and public.is_admin())
  with check (bucket_id = 'receipts' and public.is_admin());
