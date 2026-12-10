-- Roster now also returns the absence notice time, so a tutor's correction can resend it
-- instead of wiping it (which would flip an on-time absence to charged). notice_at is not money.
-- The column list changes, so create or replace is not enough.
drop function public.tutor_lesson_roster(uuid[]);

create function public.tutor_lesson_roster(p_lesson_ids uuid[])
returns table (
  lesson_id uuid, student_id uuid, first_name text, last_name text,
  year_level text, subjects text, parent_phone text, attendance text, notice_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select ls.lesson_id, s.id, s.first_name, s.last_name, s.year_level, s.subjects,
         f.phone, ls.attendance, ls.notice_at
  from public.lesson_students ls
  join public.lessons l on l.id = ls.lesson_id
  join public.students s on s.id = ls.student_id
  join public.families f on f.id = s.family_id
  where ls.lesson_id = any (p_lesson_ids)
    and ((l.tutor_id = auth.uid() and public.is_staff()) or public.is_admin())
$$;

revoke execute on function public.tutor_lesson_roster(uuid[]) from public, anon;
grant execute on function public.tutor_lesson_roster(uuid[]) to authenticated;
