-- Titanium back office: weekly lesson generation and lesson student sync.

-- Steps 2 and 3: insert missing slots, then sync students. Never deletes lessons.
-- Internal: not granted to any API role; called by the two public functions below.
create function public.office_generate_lessons(p_class_id uuid, p_until date, p_now timestamptz)
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  c public.classes%rowtype;
  v_today date := (p_now at time zone 'Australia/Adelaide')::date;
  v_inserted int := 0;
begin
  select * into c from public.classes where id = p_class_id;
  if not found then return 0; end if;

  if c.weekday is not null then
    insert into public.lessons (class_id, tutor_id, scheduled_for, starts_at, duration_minutes, mode)
    select c.id, c.tutor_id, s.slot, s.slot, c.duration_minutes, c.mode
    from (
      select ((d::date + c.start_time) at time zone 'Australia/Adelaide') as slot
      from generate_series(
        greatest(c.starts_on, v_today)::timestamp,
        least(coalesce(c.ends_on, date '9999-12-31'),
              least(coalesce(p_until, v_today + 182), v_today + 365))::timestamp,
        interval '1 day') as d
      where extract(dow from d) = c.weekday
    ) s
    on conflict (class_id, scheduled_for) do nothing;
    get diagnostics v_inserted = row_count;
  end if;

  -- Students: unrecorded scheduled lessons only; recorded lessons keep their list.
  insert into public.lesson_students (lesson_id, student_id)
  select l.id, e.student_id
  from public.lessons l
  join public.enrolments e
    on e.class_id = l.class_id
   and e.starts_on <= (l.starts_at at time zone 'Australia/Adelaide')::date
   and (e.ends_on is null or e.ends_on >= (l.starts_at at time zone 'Australia/Adelaide')::date)
  where l.class_id = c.id and l.status = 'scheduled' and l.recorded_at is null
  on conflict (lesson_id, student_id) do nothing;

  delete from public.lesson_students ls
  using public.lessons l
  where ls.lesson_id = l.id
    and l.class_id = c.id and l.status = 'scheduled' and l.recorded_at is null
    and l.starts_at > p_now
    and not exists (
      select 1 from public.enrolments e
      where e.class_id = l.class_id and e.student_id = ls.student_id
        and e.starts_on <= (l.starts_at at time zone 'Australia/Adelaide')::date
        and (e.ends_on is null or e.ends_on >= (l.starts_at at time zone 'Australia/Adelaide')::date)
    );

  return v_inserted;
end $$;

create function public.sync_class_lessons(
  p_class_id uuid, p_until date default null, p_now timestamptz default now())
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  c public.classes%rowtype;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into c from public.classes where id = p_class_id;
  if not found then return 0; end if;

  -- Step 1: drop future, unrecorded, unmoved lessons that no longer fit the pattern.
  if c.weekday is not null then
    delete from public.lessons l
    where l.class_id = c.id
      and l.status = 'scheduled' and l.recorded_at is null
      and l.starts_at = l.scheduled_for
      and l.scheduled_for > p_now
      and (
        extract(dow from l.scheduled_for at time zone 'Australia/Adelaide') <> c.weekday
        or (l.scheduled_for at time zone 'Australia/Adelaide')::time <> c.start_time
        or (l.scheduled_for at time zone 'Australia/Adelaide')::date < c.starts_on
        or (c.ends_on is not null and (l.scheduled_for at time zone 'Australia/Adelaide')::date > c.ends_on)
      );
  end if;

  return public.office_generate_lessons(p_class_id, p_until, p_now);
end $$;

create function public.ensure_lessons_through(p_until date, p_now timestamptz default now())
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  for r in select id from public.classes where weekday is not null and not archived loop
    perform public.office_generate_lessons(r.id, p_until, p_now);
  end loop;
end $$;

revoke execute on function public.office_generate_lessons(uuid, date, timestamptz) from public, anon, authenticated;
revoke execute on function public.sync_class_lessons(uuid, date, timestamptz) from public, anon;
revoke execute on function public.ensure_lessons_through(date, timestamptz) from public, anon;
grant execute on function public.sync_class_lessons(uuid, date, timestamptz) to authenticated;
grant execute on function public.ensure_lessons_through(date, timestamptz) to authenticated;
