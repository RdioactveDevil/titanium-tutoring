-- Signup hardening (migration 7): a password chosen at signup is never kept, and an
-- uninvited email gets the same generic refusal.

insert into staff_invites (email, role, full_name) values
  ('pw@tt-office.invalid', 'tutor', 'TEST Password'),
  ('otp@tt-office.invalid', 'tutor', 'TEST Otp'),
  ('nullpw@tt-office.invalid', 'admin', 'TEST Nullpw');

-- Password signup for an invited email (an attacker guessing the address, or GoTrue's
-- OTP signup with its random temporary password): the user is created, but password-less.
insert into auth.users (id, email, encrypted_password) values
  ('00000000-0000-0000-0000-0000000021a1', 'pw@tt-office.invalid', '$2a$10$abcdefghijklmnopqrstuuJ9tJ1z0H3n8m7vQe5bq6t8m1Wl2Yx3K');
-- Password-less signups ('' as GoTrue stores it, and null).
insert into auth.users (id, email, encrypted_password) values
  ('00000000-0000-0000-0000-0000000021a2', 'otp@tt-office.invalid', ''),
  ('00000000-0000-0000-0000-0000000021a3', 'nullpw@tt-office.invalid', null);

do $$ begin
  if (select encrypted_password from auth.users where id = '00000000-0000-0000-0000-0000000021a1') <> '' then
    raise exception 'signup: a password set before confirmation was kept';
  end if;
  if exists (select 1 from auth.users where email like '%@tt-office.invalid' and coalesce(encrypted_password, '') <> '') then
    raise exception 'signup: a new user has a password';
  end if;
  if (select count(*) from staff where email like '%@tt-office.invalid') <> 3 then
    raise exception 'signup: invited users should each get a staff row';
  end if;
  if not exists (select 1 from staff where id = '00000000-0000-0000-0000-0000000021a3' and role = 'admin') then
    raise exception 'signup: invite role not applied';
  end if;
  if exists (select 1 from staff_invites where email like '%@tt-office.invalid') then
    raise exception 'signup: invites not consumed';
  end if;
end $$;

-- Uninvited: refused, with or without a password, with one generic message.
do $$ declare m1 text; m2 text; begin
  begin
    insert into auth.users (id, email, encrypted_password)
      values ('00000000-0000-0000-0000-0000000021e1', 'stranger1@tt-office.invalid', '$2a$10$abcdefghijklmnopqrstuuJ9tJ1z0H3n8m7vQe5bq6t8m1Wl2Yx3K');
    raise exception 'signup: uninvited password signup allowed';
  exception when others then m1 := sqlerrm; end;
  begin
    insert into auth.users (id, email, encrypted_password)
      values ('00000000-0000-0000-0000-0000000021e2', 'stranger2@tt-office.invalid', '');
    raise exception 'signup: uninvited password-less signup allowed';
  exception when others then m2 := sqlerrm; end;
  if m1 <> 'signup refused' or m2 <> 'signup refused' then
    raise exception 'signup: refusal messages differ or leak (%, %)', m1, m2;
  end if;
end $$;

-- Later password changes (set-password after the email link) are still allowed.
update auth.users set encrypted_password = '$2a$10$newhashnewhashnewhashnuJ9tJ1z0H3n8m7vQe5bq6t8m1Wl2Yx3K',
                      email_confirmed_at = now()
 where id = '00000000-0000-0000-0000-0000000021a1';
do $$ begin
  if (select encrypted_password from auth.users where id = '00000000-0000-0000-0000-0000000021a1') = '' then
    raise exception 'signup: password update after confirmation was blocked';
  end if;
end $$;
