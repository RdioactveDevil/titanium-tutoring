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
