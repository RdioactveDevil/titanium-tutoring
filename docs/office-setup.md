# Back office setup checklist (owner)

The back office at `/office` uses its own free Supabase project, separate from GradeFarm's:

- Project: `titanium-tutoring-office` (ref `rwthhbbknbvtguptlego`), region Sydney (ap-southeast-2)
- Organisation: Titanium Tutoring
- Database migrations 1–4 are already applied.

## 1. Add the two settings wherever the site runs

Add both of these in Replit Secrets and on the production host:

```
NEXT_PUBLIC_SUPABASE_URL=https://rwthhbbknbvtguptlego.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_KRcbfoMkNPlb6e_zpeGtFA_fM_LbYwO
```

Both values are safe to put in a browser. The project's secret key is never needed: don't copy it anywhere.

## 2. Email and sign-in (Supabase dashboard → Authentication)

1. **Sign In / Providers → Email:** keep **Confirm email** turned ON. This matters: it stops anyone signing up with a staff member's invited email before they do.
2. **Emails → SMTP Settings:** turn on custom SMTP using Resend. The details are host `smtp.resend.com`, port `465`, username `resend`, and your Resend API key as the password. Set the sender to an address on your verified domain, such as `office@titaniumtutoring.com.au`. Supabase's built-in email only allows a few emails an hour, which is fine for testing but not for real use.
3. **URL Configuration:** set the Site URL to your live site (for example `https://titaniumtutoring.com.au`). Add the redirect URL `https://<your site>/office/auth/confirm`, plus the same path on your Replit dev URL if you test there.

## 3. First admin

Only invited emails can sign up. To invite an admin (including yourself, the first time), open the Supabase SQL editor and run:

```sql
insert into staff_invites (email, role, full_name) values ('name@example.com', 'admin', 'Full Name');
```

Then sign up at `/office/signup` with that email and click the link in the confirmation email. After that, invite tutors from the Tutors screen in the back office.

## 4. Backups

The free plan has no downloadable backups. A weekly encrypted backup is set up as a GitHub Action, and its secrets are listed in the backups section added later in this file.

## 5. Before go-live

Run `supabase/office-wipe-test-data.sql` in the SQL editor to clear any test data. It is added later in this file's checklist.

## Free plan notes

- A free project pauses after 7 days with no activity. You'll get an email first, and you can restore it from the dashboard. Normal weekly use keeps it awake, and so does the weekly backup.
- The limits are 500 MB of database storage and 1 GB of file storage (receipts). That is plenty for years of a tutoring business.
