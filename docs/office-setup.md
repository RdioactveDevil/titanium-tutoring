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

The free plan has no downloadable backups, so a weekly encrypted backup runs as a GitHub Action (every Monday morning, Adelaide time). It needs two secrets in GitHub.

1. **Get the connection string.** In the Supabase dashboard click **Connect**, choose **Session pooler**, and copy the connection string. Replace `[YOUR-PASSWORD]` with the database password. If you've forgotten it, reset it under **Project Settings → Database**.
2. **Choose a passphrase.** Make up a long one (a few random words strung together works well) and save it in your password manager now. **Without this passphrase the backups cannot be read.**
3. **Add both as repository secrets.** In GitHub open the repo, then **Settings → Secrets and variables → Actions → New repository secret**. Add:
   - `OFFICE_DB_URL`: the connection string from step 1
   - `BACKUP_PASSPHRASE`: the passphrase from step 2
4. **Run it once by hand.** Go to **Actions → Office backup → Run workflow**. Wait for it to finish and check it shows a green tick. If it is red, open the run: the first step says if a secret is missing.
5. **Download a backup.** Open a finished run and look under **Artifacts** at the bottom. Backups are kept for 90 days.

Receipt files are **not** in the backup. If you ever need them, download them from **Storage → receipts** in the Supabase dashboard.

### Restoring a backup

For looking at old data or copying rows back:

1. Download the backup file and decrypt it (it asks for the passphrase):
   ```
   gpg -d tt-office-YYYY-MM-DD.sql.gpg > backup.sql
   ```
2. Load it into a scratch Postgres 17 (this needs Docker), not the live project:
   ```
   docker run --rm -e POSTGRES_PASSWORD=x -p 5432:5432 postgres:17
   psql postgresql://postgres:x@localhost:5432/postgres -f backup.sql
   ```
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
2. Set up Resend email and turn on Confirm email (section 2, steps 1 and 2).
3. Set the Site URL and redirect URL (section 2, step 3).
4. Invite yourself as the first admin, then sign up at `/office/signup` with that invited email and click the link in the confirmation email (section 3).
5. Add the `OFFICE_DB_URL` and `BACKUP_PASSPHRASE` secrets, then run the backup once by hand and check it is green (section 4).
6. Clear test data (section 5), if you entered any.
7. Enter your terms, then invite your tutors and set their hourly rates, then add your families and students.

## Free plan notes

- A free project pauses after 7 days with no activity. You'll get an email first, and you can restore it from the dashboard. Normal weekly use keeps it awake, and so does the weekly backup.
- The limits are 500 MB of database storage and 1 GB of file storage (receipts). That is plenty for years of a tutoring business.
