insert into staff_invites (email, role, full_name) values ('admin@example.com', 'admin', 'Ada Admin');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a0', 'admin@example.com');

select office_test.as_anon();
do $$ declare v_id uuid; begin
  v_id := public.submit_enquiry(jsonb_build_object(
    'parent_name', '  Pat Parent ', 'email', 'pat@example.com', 'phone', '   ', 'message', repeat('x', 5000)));
  if v_id is null then raise exception 'submit: no id'; end if;
  perform set_config('office_test.enq', v_id::text, true);
end $$;
-- as anon, select returns nothing (and the insert above did not leak)
do $$ begin
  begin
    if (select count(*) from enquiries) <> 0 then raise exception 'anon select returned rows'; end if;
  exception when insufficient_privilege then null; end;
  begin
    perform public.submit_enquiry('{"parent_name":"Pat"}');
    raise exception 'missing contact allowed';
  exception when others then if sqlerrm <> 'invalid enquiry' then raise; end if; end;
  begin
    perform public.submit_enquiry('{"email":"a@b.c"}');
    raise exception 'missing parent allowed';
  exception when others then if sqlerrm <> 'invalid enquiry' then raise; end if; end;
end $$;
reset role;
do $$ declare e public.enquiries%rowtype; begin
  select * into e from enquiries where id = current_setting('office_test.enq')::uuid;
  if e.stage <> 'new' or e.source <> 'website' then raise exception 'stage/source'; end if;
  if e.parent_name <> 'Pat Parent' then raise exception 'not trimmed'; end if;
  if e.phone is not null then raise exception 'empty string should be null'; end if;
  if length(e.message) <> 2000 then raise exception 'message length %', length(e.message); end if;
  if e.last_contacted_at is not null then raise exception 'last_contacted_at preset'; end if;
end $$;

select office_test.login('00000000-0000-0000-0000-0000000000a0');
do $$ begin
  insert into enquiry_notes (enquiry_id, author_id, body)
    values (current_setting('office_test.enq')::uuid, '00000000-0000-0000-0000-0000000000a0', 'Called');
  if (select last_contacted_at from enquiries where id = current_setting('office_test.enq')::uuid) is null then
    raise exception 'note did not update last_contacted_at'; end if;
end $$;
reset role;

-- I1: per-field caps and a global throttle on website enquiries (the RPC is callable by anyone with the public key).
select office_test.as_anon();
do $$ declare v_id uuid; begin
  v_id := public.submit_enquiry(jsonb_build_object(
    'parent_name', repeat('p', 500), 'student_first_name', repeat('s', 500), 'year_level', repeat('y', 500),
    'school', repeat('k', 500), 'subject', repeat('j', 500), 'state', repeat('t', 500),
    'email', repeat('e', 500), 'phone', repeat('9', 500), 'message', repeat('m', 5000)));
  perform set_config('office_test.capped', v_id::text, true);
end $$;
reset role;
do $$ declare e public.enquiries%rowtype; begin
  select * into e from enquiries where id = current_setting('office_test.capped')::uuid;
  if length(e.parent_name) <> 120 or length(e.student_first_name) <> 80 or length(e.year_level) <> 40
     or length(e.school) <> 120 or length(e.subject) <> 200 or length(e.state) <> 60
     or length(e.email) <> 200 or length(e.phone) <> 40 or length(e.message) <> 2000 then
    raise exception 'caps: field lengths % % % % % % % % %', length(e.parent_name), length(e.student_first_name), length(e.year_level), length(e.school), length(e.subject), length(e.state), length(e.email), length(e.phone), length(e.message);
  end if;
end $$;

-- Manual (non-website) enquiries never count towards the throttle.
insert into enquiries (parent_name, phone, source) select 'TEST Phone', '0400', 'phone' from generate_series(1, 40);
-- 2 website enquiries exist so far; fill up to 30 in the last 10 minutes.
insert into enquiries (parent_name, phone, source) select 'TEST Web', '0400', 'website' from generate_series(1, 28);
-- Older ones are outside the window.
insert into enquiries (parent_name, phone, source, created_at)
  select 'TEST Old', '0400', 'website', now() - interval '11 minutes' from generate_series(1, 50);

select office_test.as_anon();
do $$ begin
  begin
    perform public.submit_enquiry('{"parent_name":"TEST Flood","phone":"0400"}');
    raise exception 'throttle: 31st website enquiry in 10 minutes was accepted';
  exception when others then
    if sqlerrm <> 'too many enquiries' then raise; end if;
  end;
end $$;
reset role;
do $$ begin
  if exists (select 1 from enquiries where parent_name = 'TEST Flood') then raise exception 'throttle: row inserted'; end if;
end $$;
-- One under the limit is still accepted.
delete from enquiries where id = (select id from enquiries where parent_name = 'TEST Web' limit 1);
select office_test.as_anon();
select public.submit_enquiry('{"parent_name":"TEST Last","phone":"0400"}');
reset role;
