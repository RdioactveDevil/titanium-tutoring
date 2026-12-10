-- Titanium back office: recording lessons (charge/pay rules) and public enquiry intake.

create function public.record_lesson(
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

create function public.override_lesson_flags(p_lesson_id uuid, p_pay_tutor boolean, p_charges jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if not exists (select 1 from public.lessons where id = p_lesson_id) then
    raise exception 'lesson not found';
  end if;
  update public.lessons set pay_tutor = p_pay_tutor, flags_overridden = true where id = p_lesson_id;
  update public.lesson_students ls
     set charge = (coalesce(p_charges, '{}'::jsonb) ->> ls.student_id::text)::boolean
   where ls.lesson_id = p_lesson_id
     and coalesce(p_charges, '{}'::jsonb) ? ls.student_id::text;
end $$;

-- Public website form. The only function callable by anon.
create function public.submit_enquiry(p jsonb) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  k text;
  v jsonb := '{}'::jsonb;
begin
  foreach k in array array['parent_name','student_first_name','year_level','school','subject','state','email','phone','message'] loop
    v := v || jsonb_build_object(k, nullif(left(btrim(coalesce(p ->> k, '')), 2000), ''));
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

create function public.office_note_touch_enquiry() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.enquiries set last_contacted_at = now() where id = new.enquiry_id;
  return new;
end $$;

create trigger office_note_touch_enquiry after insert on public.enquiry_notes
  for each row execute function public.office_note_touch_enquiry();

revoke execute on function public.record_lesson(uuid, text, uuid[], jsonb, text, timestamptz) from public, anon;
revoke execute on function public.override_lesson_flags(uuid, boolean, jsonb) from public, anon;
revoke execute on function public.submit_enquiry(jsonb) from public;
revoke execute on function public.office_note_touch_enquiry() from public, anon, authenticated;
grant execute on function public.record_lesson(uuid, text, uuid[], jsonb, text, timestamptz) to authenticated;
grant execute on function public.override_lesson_flags(uuid, boolean, jsonb) to authenticated;
grant execute on function public.submit_enquiry(jsonb) to anon, authenticated;
