-- Smoke test for the harness: auth.uid() follows office_test.login().
do $$ begin
  if auth.uid() is not null then
    raise exception 'smoke: auth.uid() should be null before login';
  end if;
end $$;

select office_test.login('00000000-0000-0000-0000-000000000001');

do $$ begin
  if auth.uid() is distinct from '00000000-0000-0000-0000-000000000001'::uuid then
    raise exception 'smoke: auth.uid() should equal the logged-in uuid';
  end if;
end $$;

reset role;
select office_test.as_anon();

do $$ begin
  if auth.uid() is not null then
    raise exception 'smoke: auth.uid() should be null for anon';
  end if;
end $$;
