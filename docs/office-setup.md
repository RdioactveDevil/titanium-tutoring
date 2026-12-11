# Back office setup checklist (owner)

The back office at `/office` uses its own free Supabase project, separate from GradeFarm's:

- Project: `titanium-tutoring-office` (ref `rwthhbbknbvtguptlego`), region Sydney (ap-southeast-2)
- Organisation: Titanium Tutoring
- Database migrations 1–7 (`supabase/migrations`) are applied by the developer. You don't need to run them.

## 1. The two Supabase settings (already built in)

The site already knows these two values (they're built into `lib/office/supabase/config.ts`), so nothing is needed on Vercel or Replit. Only set them as environment variables if you ever move to a different Supabase project:

```
NEXT_PUBLIC_SUPABASE_URL=https://rwthhbbknbvtguptlego.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_KRcbfoMkNPlb6e_zpeGtFA_fM_LbYwO
```

Both values are safe to put in a browser. The project's secret key is never needed: don't copy it anywhere.

## 2. Email and sign-in (Supabase dashboard → Authentication)

1. **Sign In / Providers → Email:** keep **Confirm email** turned ON. Without it, anyone who guesses an invited email address could be signed straight in as that person. (Guessing an address is otherwise harmless: the database throws away any password chosen at sign-up, so only whoever opens the emailed link gets in, and they choose the password afterwards.)
2. **Emails → SMTP Settings:** turn on custom SMTP using Resend. The details are host `smtp.resend.com`, port `465`, username `resend`, and your Resend API key as the password. Set the sender to an address on your verified domain, such as `office@titaniumtutoring.com.au`. Supabase's built-in email only allows a few emails an hour, which is fine for testing but not for real use.
3. **URL Configuration:** set the Site URL to your live site (for example `https://titaniumtutoring.com.au`). Add the redirect URL `https://<your site>/office/auth/confirm`, plus the same path on your Replit dev URL if you test there. Nothing extra is needed for `/office/set-password`: the confirm page sends people there itself.
4. **Emails → Templates:** change the link in three templates so it goes through the office's confirm page. In each template, replace the whole `<a href="...">` link with the one below (keep the rest of the wording as you like):
   - **Confirm signup** (sent the first time an invited person asks for a link):
     ```html
     <a href="{{ .SiteURL }}/office/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/office/set-password">Set up your account</a>
     ```
   - **Magic link** (sent if they ask for a sign-up link again after their account exists):
     ```html
     <a href="{{ .SiteURL }}/office/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink&next=/office/set-password">Sign in and choose a password</a>
     ```
   - **Reset password** (sent by "Forgot password?" on the sign-in page):
     ```html
     <a href="{{ .SiteURL }}/office/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/office/set-password">Choose a new password</a>
     ```
   These links use the Site URL, so testing on the Replit dev URL means temporarily setting the Site URL to it (and back again afterwards).
5. Leave **Secure password change** and **Require current password when updating** at their defaults (off). New staff have no password to type in when they choose their first one.

### How a new staff member gets in

1. You invite them (section 3 for an admin, the Tutors screen for a tutor).
2. They open `/office/signup`, enter the invited email and press **Email me a sign-in link**. The page always says the same thing, whether or not the email was invited.
3. They click the link in the email, which signs them in and opens **Choose your password**.
4. From then on they sign in at `/office/login` with email and password. If they forget it, **Forgot password?** emails them a link to choose a new one.

## 3. First admin

Only invited emails can join. To invite an admin (including yourself, the first time), open the Supabase SQL editor and run:

```sql
insert into staff_invites (email, role, full_name) values ('name@example.com', 'admin', 'Full Name');
```

Then follow "How a new staff member gets in" above with that email. After that, invite tutors from the Tutors screen in the back office.

## 4. Backups

The free plan has no downloadable backups, so a weekly encrypted backup runs as a GitHub Action every Monday at about 2:47am Adelaide time in daylight saving, 1:47am otherwise (GitHub sometimes starts it a little late). It needs two secrets in GitHub.

1. **Get the connection string.** In the Supabase dashboard click **Connect**, choose **Session pooler**, and copy the connection string. Replace `[YOUR-PASSWORD]`, including the square brackets, with the database password. If you've forgotten it, reset it under **Project Settings → Database**; when you choose the new one, use only letters and numbers (other characters would need special encoding in the connection string).
2. **Choose a passphrase.** Make up a long one (a few random words strung together works well) and save it in your password manager now. **Without this passphrase the backups cannot be read.**
3. **Add both as repository secrets.** In GitHub open the repo, then **Settings → Secrets and variables → Actions → New repository secret**. Add:
   - `OFFICE_DB_URL`: the connection string from step 1
   - `BACKUP_PASSPHRASE`: the passphrase from step 2
4. **Run it once by hand.** Go to **Actions → Office backup → Run workflow**. (The **Run workflow** button only appears once the back office code has been merged into the main branch.) Wait for it to finish and check it shows a green tick. If it is red, open the run: the first step says if a secret is missing.
5. **Download a backup.** Open a finished run and look under **Artifacts** at the bottom. Backups are kept for 90 days.

Receipt files are **not** in the backup. If you ever need them, download them from **Storage → receipts** in the Supabase dashboard.

### Restoring a backup

For looking at old data or copying rows back:

1. Download the backup file and decrypt it (it asks for the passphrase):
   ```
   gpg -d tt-office-YYYY-MM-DD.sql.gpg > backup.sql
   ```
2. Load it into a scratch Postgres 17 (this needs Docker), not the live project. Start the database in the background, wait about 10 seconds for it to start, then load the file:
   ```
   docker run -d --name tt-restore -e POSTGRES_PASSWORD=x -p 5432:5432 postgres:17
   psql postgresql://postgres:x@localhost:5432/postgres -f backup.sql
   ```
   Some errors about missing roles or the `auth` schema are normal (those belong to Supabase, not your data). When you're finished, remove it with `docker rm -f tt-restore`.
3. Look at the data there and copy rows back as needed.

For a full rebuild (for example, the project was lost), ask a developer. In short: create a new Supabase project, apply `supabase/migrations` in order, then load the `public` data from the scratch database into it (`pg_dump --data-only --schema=public`).

## 5. Clearing test data before go-live

While you test, the back office fills up with made-up families and lessons. To clear them out:

1. Run the backup once more (section 4, step 4) so there is a safe copy.
2. Open `supabase/office-wipe-test-data.sql`, copy all of it into the Supabase **SQL editor**, and run it. **This cannot be undone.**
3. Delete test receipt files by hand: **Storage → receipts**, select the files and delete them. SQL can't do this.

The script deletes families, students, enquiries, classes, enrolments, lessons, hour packs, payments, adjustments and expenses. It **keeps** staff, invites, tutor rates, settings, expense categories and terms. It also removes any test logins whose email ends in `@tt-office.invalid`.

## Go-live checklist

Do these in order:

1. Add the two settings on the production host and in Replit Secrets (section 1).
2. Set up Resend email, keep Confirm email on, and change the three email templates (section 2, steps 1, 2 and 4).
3. Set the Site URL and redirect URL (section 2, step 3).
4. Invite yourself as the first admin, then ask for a sign-in link at `/office/signup`, click it and choose your password (section 3).
5. Add the `OFFICE_DB_URL` and `BACKUP_PASSPHRASE` secrets, then run the backup once by hand and check it is green (section 4).
6. Clear test data (section 5), if you entered any.
7. Enter your terms, then invite your tutors and set their hourly rates, then add your families and students.

## Free plan notes

- A free project pauses after 7 days with no activity. You'll get an email first, and you can restore it from the dashboard. Normal weekly use of the back office keeps it awake.
- The limits are 500 MB of database storage and 1 GB of file storage (receipts). That is plenty for years of a tutoring business.
