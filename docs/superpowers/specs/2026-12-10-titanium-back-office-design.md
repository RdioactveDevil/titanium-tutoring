# Titanium Tutoring back office: design

*2026-12-10* · Status: draft, awaiting owner approval

Project 1 of 2. Project 2 (the automatic connection to GradeFarm) gets its own
design once this is running.

## Why

Titanium Tutoring (TT) runs group and 1:1 classes, online and in person, in SA,
VIC and online. Today enquiries arrive as Formspree emails, and scheduling,
tutor assignment and money are tracked by hand ("not much yet" for finances).
The owner wants one place to run the business: take an enquiry through to an
enrolled student, assign a tutor and a class, see every class on a calendar,
know which lessons actually ran, and see the money: income, expenses, what
each class and student is worth, and who owes what.

### TT and GradeFarm stay separate (owner's decision)

- **TT** is the tutoring business. It owns enquiries, families, tutor
  assignment, scheduling, the calendar and money (invoicing later).
- **GradeFarm** (gradefarm.com.au, repo `RdioactveDevil/sace-platform`) is a
  separate digital product, open to students and tutors outside TT. TT is one
  of its customers: TT tutors use it to run online lessons (video room),
  homework, assignments and diagnostics.
- So TT's families, finances and schedule live in **TT's own database**, never
  in GradeFarm's. Project 2 will make TT create the matching GradeFarm session
  automatically. Until then a lesson can carry a pasted GradeFarm link.

## Goals

1. **CRM.** Every enquiry is a card on a board, moving through
   *New enquiry → Contacted → Trial booked → Enrolled*, or *Not proceeding*.
   Website contact-form submissions arrive automatically. Phone and
   word-of-mouth enquiries are added by hand. Each card holds the form's
   details, notes and a last-contacted date.
2. **Families, students, tutors.** Moving a card to *Enrolled* creates the
   family and student from the card's details, then leads straight into
   enrolling them in a class with a tutor.
3. **Classes and scheduling.** Group or 1:1 classes, online or in person,
   one-off or weekly recurring, each with a tutor.
4. **Calendar.** The admin sees every lesson in a week view, colour-coded by
   tutor and filterable by tutor, student and online/in person. A tutor sees
   only their own lessons.
5. **Recording lessons.** The admin or the tutor marks each lesson *happened*,
   *cancelled*, and each student *present* or *absent*. This drives what
   families are charged and what tutors are paid.
6. **Finances.** Three ways families pay, tutor pay at an hourly rate, payments
   recorded as bank transfers arrive, an expense log, a monthly dashboard,
   what each class, student and tutor is worth, and what each family owes.
   CSV export for the accountant.

## Non-goals (this project)

- Student follow-up or progress notes (owner: "leave follow-up out for now").
- Creating, sending or emailing invoices (later project). Families still pay
  by bank transfer (BSB, account number) as today.
- Parent or student logins.
- Online card payments, PayTo or direct debit.
- The automatic GradeFarm connection (project 2).
- Accounting: GST returns, BAS, payroll processing. TT is only a tracker. Its
  CSV export goes to the accountant, and moving to Xero later must stay easy.
- Lesson reminder emails or texts to families (GradeFarm already sends
  reminders for its sessions).

## Anti-goals (would make this a failure even if it works)

- Entering the same thing twice (the reason for building this at all).
- Tutors seeing fees, family balances or business finances.
- Any slowdown, layout change or SEO loss on the public marketing site.
- TT family or money data ending up in GradeFarm's database.
- Children's personal data readable by anyone who shouldn't see it.

## Constraints

- Lives in this repo: the TT marketing site, **Next.js 16.2 / React 19**.
  AGENTS.md: this Next.js has breaking changes; read
  `node_modules/next/dist/docs/` before writing code.
- The site runs on Replit (`npm run dev`, port 5000), and already has a server
  API route (`app/api/decode`). The back office needs that server runtime
  (API routes, auth), so no static export.
- Money in **AUD**, stored as integer cents. GST at 10%.
- Times stored in UTC and shown in **Australia/Adelaide** time. Some families
  are in VIC or online, but the business runs on Adelaide time.
- Tutors will mostly use it on their phones, between lessons: tutor screens
  must work well on a phone.
- The contact form must keep emailing the owner via Formspree as today.

## Approaches considered

**Where the back office lives:**

- **A. Inside GradeFarm's admin.** It already has tutors, rosters, classes,
  recurring sessions and video. Rejected by the owner: GradeFarm is a
  separate product with non-TT users, and the businesses must stay separable.
- **B. On the TT site, with its own database (chosen).** It keeps TT's data and
  money separate. Lessons would be entered in TT and again in GradeFarm until
  project 2 links them, so in the meantime a lesson can carry a pasted
  GradeFarm link.
- **C. On the TT site, reading and writing GradeFarm's database directly.**
  Rejected: two apps editing the same tables, and it breaks the separation.

**How TT and GradeFarm connect (project 2, chosen direction):** TT owns the
schedule and creates, updates and cancels the matching GradeFarm session
through a small private API that only TT can call. Rejected alternatives were
pasting links forever (double entry) and having tutors schedule in GradeFarm
for TT to read (that gives the schedule to GradeFarm, and in-person lessons
would have no home).

## Users and access

| Who | Can |
|---|---|
| **Admin** (the owner; more admin accounts can be added later) | Everything. |
| **Tutor** | Their own calendar and lessons. For students in their classes: name, year level, subject, parent's phone. Mark their own lessons happened or cancelled, and each student present or absent. See their own hours and pay for a period. **Can't see** fees, pricing, family balances, other tutors' lessons or any finances. |
| Parents, students | No access. |

- Tutors are invited by the admin by email and set their own login.
- Access is enforced in the database (row-level rules), not only by hiding
  screens.
- The back office is kept out of search engines (excluded in `robots.ts`,
  noindex) and out of the public site's navigation, apart from a small
  "Staff login" link in the footer.

## CRM

**Card fields** (the contact form's fields, so nothing is retyped): parent's
name, student's first name, year level, school, subject (free text), state
(SA / VIC / Online), parent's email, parent's phone, "main challenges"
message. The live form has no student-name field, so an **optional
"Student's first name" field** is added to `/contact`, matching the form's
existing style. This is the only visible change to the public site. Plus source (website,
phone, referral, other), stage, last-contacted date, and a reason when
*Not proceeding*.

**Notes:** a dated list on each card (who wrote it, when). Adding a note
sets last-contacted to today.

**Board:** one column per stage. Cards move by drag or by a stage dropdown
(the dropdown is needed on phones). Each column is sorted oldest-contacted
first, so stale leads rise to the top.

**Website form:** `/contact` keeps posting to Formspree as now, and also posts
to a new TT endpoint that creates a *New enquiry* card. If either fails the
user still sees success when the other worked. A failure is logged, never
shown. The endpoint needs basic spam protection (a hidden honeypot field and
a rate limit).

**Trials:** moving a card to *Trial booked* creates the family (parent name,
email, phone) and student (name, year, school) from the card, marked
**prospective**, and opens a form to schedule the trial. The trial is a
normal lesson with a "trial" tag. It shows on the calendar and on the
tutor's phone, and it's recorded like any lesson. Its defaults are
*charge family: no* and *pay tutor: yes*, and the admin can change either.
Prospective families are left out of owing and finance lists unless
something was charged.

**Enrolling:** *Enrolled* creates the family and student (or, after a trial,
marks them active) and opens the enrol-in-a-class screen. *Not proceeding*
marks a prospective family inactive. A sibling can be added to an existing
family. The card keeps a link to the family.

**Without the CRM:** the admin can also add families, students and classes
directly, for clients who were already enrolled before go-live, or for any
enrolment that skipped an enquiry.

## Families, students, tutors

- **Family:** parent/guardian name(s), email(s), phone(s), notes. The unit
  that pays and owes.
- **Student:** belongs to one family; name, year level, school, subjects.
- **Tutor:** name, email, phone, **hourly pay rate** (each tutor has their
  own), an **on-costs %** added to their cost in "worth" (e.g. 12% super for
  employees, 0 for contractors), calendar colour, active/inactive. Leaving staff become inactive, not
  deleted, so their history stays.

## Classes and lessons

- **Class:** a name (e.g. "Yr 12 Methods — Thu"), subject, **1:1 or group**,
  **online or in person**, location (room or address, for in person) or a
  GradeFarm link (online), one tutor, and the students enrolled.
- **Schedule:** a one-off lesson, or **weekly** on a day and time with a
  length, a start date and an optional end date. Holiday weeks are skipped by
  cancelling those lessons. (Fortnightly is not needed now.)
- **Lessons** are the individual dated occurrences.
  A one-off lesson can stand alone (no class needed), e.g. a trial. A single lesson can be
  moved, cancelled, or covered by a different tutor without changing the
  class. Changing a class's weekly time affects future lessons only.
- **Enrolment:** a student in a class, from a date (and optionally to a date),
  with a pricing type (below). A student can be in several classes.

## Calendar

- **Admin:** a week view (default) and a day view, with every lesson
  colour-coded by tutor. Filters: tutor, student, online / in person.
- **Tutor:** the same views, showing only their own lessons. On a phone, the
  default is a list of today and the coming days.
- **Clicking a lesson:** time, class, tutor, students, location or GradeFarm
  link, and the record-the-lesson controls.

```
          Mon            Tue            Wed
 4:00pm  [Sarah] Yr12   [James] UCAT
         Methods 1:1    group (6)
         Online         Room 1
 5:00pm                 [Sarah] Yr9    [James] SACE
                        Maths group    Physics 1:1
```

## Recording lessons

Either the admin or the lesson's tutor records it:

- **Happened:** every enrolled student defaults to present. Untick anyone
  absent.
- **Cancelled:** say **who cancelled** (family, tutor, or TT) and when notice
  was given. This defaults to the moment it's recorded and can be changed,
  because tutors often record after the fact. For a group lesson, a
  family's cancellation is recorded as that student being absent with
  notice, since the lesson still runs.

The admin dashboard lists **lessons not yet recorded** that have already
ended, so none are missed.

**Charge and pay rules.** Every outcome sets two flags: *charge the family*
(for each student) and *pay the tutor* (for the lesson). Defaults:

| Outcome | Charge family | Pay tutor |
|---|---|---|
| Happened, student present | yes | yes |
| Happened, student absent without notice, or with < 24h notice | yes | yes (the lesson ran) |
| Happened, student absent with ≥ 24h notice | no | yes (the lesson ran) |
| Family cancelled a 1:1 ≥ 24h before | no | no |
| Family cancelled a 1:1 < 24h before | yes | yes |
| Tutor or TT cancelled (any notice) | no | no |
| Trial lesson | no | yes |

The 24h notice period is a setting. Only the admin sees and can override the
flags on any lesson. Tutors just record what happened.

A **group** lesson pays the tutor once, for its length. Each student is
charged on their own.

## Money

All amounts are in cents, AUD.

### How families pay (one pricing type per enrolment)

- **Per lesson:** a rate (e.g. $70). Each charged lesson adds the rate to what
  the family owes and to the lesson's value.
- **Per term:** a fee per term (e.g. $650). The admin keeps a list of
  **terms** (name, start date, end date). The fee repeats each term
  automatically at the same amount until the enrolment ends. The admin can
  change the amount for any single term, e.g. a reduced fee for joining
  mid-term. The fee is added to what the family owes on the term's start
  date, or on the enrolment date if later. For "what it's worth", the fee is
  spread evenly across that student's lessons in the term that weren't
  cancelled without charge. Lessons for a per-term enrolment that fall outside
  any term (e.g. holiday intensives) are not charged automatically. The admin
  adds a charge adjustment if needed.
- **Hour pack:** the admin records a pack sale **for a student** (e.g. 10
  hours for $600), usable across all of that student's hour-pack enrolments.
  The price is added to what the family owes on the sale date. Each charged
  lesson uses up its length in hours, oldest pack first, and is worth that
  pack's price ÷ hours × length. The student's hours left are shown, and a
  student with **2 hours or fewer left** appears on the dashboard (the
  threshold is a setting). Hours can go negative. Overdrawn hours are taken
  out of the next pack bought, at that pack's rate, and the dashboard lists
  overdrawn students so unpaid lessons can't pile up unseen.

### Adjustments and opening balances

The admin can add a **charge or credit** to a family with a note, e.g. a
refund, a discount, or a mid-term change. At go-live each existing family
gets an **opening balance** (what they owe now), and each student on an hour
pack gets their **hours carried over** (recorded as a pack with its price, so
the lessons have a value). Past lessons before go-live are not entered.

### GST

A setting says whether TT is registered for GST. If it is, family prices are
GST-inclusive, and charges, payments and the CSV export show the GST
component (1/11). If it isn't, income has no GST. Expenses always record the
GST paid. "Worth" figures exclude GST.

### Tutor pay

Lesson length × the tutor's hourly rate, for every lesson flagged *pay tutor*.
The rate used is the one on the lesson's date, so a rate change doesn't
rewrite history. Admin and tutor both see a pay summary per tutor for any
date range (hours, amount, lesson list). Paying tutors happens outside TT,
and the admin then records it as an expense under "Tutor pay".

### Payments in

The admin records each payment as it arrives: family, date, amount, method
(default bank transfer), bank reference, note. **Owing** for a family =
everything charged (per-lesson charges, term fees, hour packs) − payments.
A family list sorted by amount owing.

### Expenses

Date, amount, GST included in it, category (Tutor pay, Rent, Advertising,
Software, Resources, Other; the admin can add more), supplier, note, and an
optional receipt photo or PDF (stored privately).

### Dashboard (admin only)

- **Cash, per month:** money in (payments) vs money out (expenses), and the
  difference.
- **Worth:** value earned minus tutor cost, by class, student, tutor or
  month, for any date range. Value comes from charged lessons (pricing rules
  above). Tutor cost comes from paid lessons. This is the "how much each
  class or student is worth" view.
- **Needs attention:** lessons not yet recorded, families owing money, hour
  packs running low, CRM cards not contacted for 7+ days.
- **CSV export** of payments, expenses and charges for a date range.

## The GradeFarm stopgap

Each online class (and a single lesson, as an override) has an optional
"GradeFarm link" field, shown to the tutor on the lesson. Nothing is sent to
or read from GradeFarm in this project.

## Database (owner's decision)

A **new Supabase project on the free plan**, in the owner's existing Supabase
organisation ("Titanium Tutoring", also on the free plan). It's separate
from GradeFarm's project (`sace-platform`): no shared tables, and no shared
auth users. If GradeFarm is ever sold, its project can be transferred to
another organisation without touching TT. It provides Postgres, auth, and
private file storage for receipts.

Free-plan limits and how the design handles them:

- **No backups you can download:** TT runs its own **automatic weekly backup**
  (a full database dump) to a private location outside Supabase. Families'
  and money records must survive a mistake or an outage. Where it's stored
  is the builder's call, but it must be private and must not be a public
  repo.
- **The project pauses after about 7 days of low activity:** daily use keeps
  it awake. In long school holidays the owner gets a warning email a week
  before, and opening the back office is enough to prevent the pause.
  Moving to the paid plan later is a settings change, not a rebuild.
- **Size limits** (database and file storage): plenty for years of records.
  Receipt photos are resized before upload.
- **Login emails:** Supabase's built-in email sender is heavily rate-limited,
  so tutor invites and login emails go through a real sender (GradeFarm
  already uses Resend; a separate TT sender is fine).

## Decided by the owner

The TT/GradeFarm split and the build order. Follow-up left out. Who can
record lessons (admin or tutor). The three pricing types. Tutors paid
hourly. CRM stages and access as described. No real finance tracking exists
today, so build a simple tracker.

## Calls made while designing (owner can override)

- Per-tutor hourly rates (rather than one rate for everyone).
- The charge and pay defaults, and the 24h notice period.
- How a term fee is spread across lessons, and when it becomes owing.
- Hour packs can go negative, and the 2-hour low-balance warning.
- Weekly is the only repeat pattern.
- A "Staff login" link in the footer.
- The balance-owing view, even though invoicing is out of scope.
- An optional "Student's first name" field on the public contact form.
- Trials: family and student created at *Trial booked*, trial free by
  default, tutor paid.
- Who cancelled decides charge and pay (tutor or TT cancellations are never
  charged or paid).
- Hour packs belong to a student, are used oldest first, and are topped up
  by the next pack when overdrawn.
- Per-term fees repeat each term at the same amount. Lessons outside a term
  aren't charged automatically.
- Existing clients are added by hand, with opening balances and carried-over
  hours. There's no import tool and no backfilled past lessons.
- A GST-registered setting rather than assuming either way.
- A per-tutor on-costs % for super.

## Left to the builder

- URL structure for the back office, component and calendar libraries,
  visual design within the site's existing look (`app/globals.css`).
- Login method (magic link, or email and password).
- How recurring lessons are stored (generated rows vs computed on read), as
  long as single lessons can be moved, cancelled and covered.
- Test approach, migrations, and where the production deployment's
  environment variables go.
