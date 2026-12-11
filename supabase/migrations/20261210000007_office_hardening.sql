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
