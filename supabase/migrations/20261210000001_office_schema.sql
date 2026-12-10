-- Titanium back office: schema. Access rules (RLS) live in a later migration.

create table staff (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('admin','tutor')),
  full_name text not null,
  email text not null unique,
  phone text,
  colour text not null default '#1f3a5f',
  on_costs_pct numeric(5,2) not null default 0 check (on_costs_pct >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table staff_invites (
  email text primary key,
  role text not null check (role in ('admin','tutor')),
  full_name text not null,
  invited_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table tutor_rates (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references staff on delete cascade,
  hourly_cents int not null check (hourly_cents > 0),
  effective_from date not null,
  created_at timestamptz not null default now(),
  unique (tutor_id, effective_from)
);

create table settings (
  id int primary key check (id = 1),
  notice_hours int not null default 24,
  low_hours_threshold numeric(6,2) not null default 2,
  stale_enquiry_days int not null default 7,
  gst_registered boolean not null default false,
  created_at timestamptz not null default now()
);
insert into settings (id) values (1);

create table expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);
insert into expense_categories (name)
  values ('Tutor pay'), ('Rent'), ('Advertising'), ('Software'), ('Resources'), ('Other');

create table terms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table families (
  id uuid primary key default gen_random_uuid(),
  parent_name text not null,
  email text,
  phone text,
  other_contacts text,
  notes text,
  status text not null default 'active' check (status in ('prospective','active','inactive')),
  created_at timestamptz not null default now()
);

create table students (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  first_name text not null,
  last_name text,
  year_level text,
  school text,
  subjects text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table enquiries (
  id uuid primary key default gen_random_uuid(),
  parent_name text,
  student_first_name text,
  year_level text,
  school text,
  subject text,
  state text,
  email text,
  phone text,
  message text,
  source text not null check (source in ('website','phone','referral','other')),
  stage text not null default 'new'
    check (stage in ('new','contacted','trial_booked','enrolled','not_proceeding')),
  not_proceeding_reason text,
  last_contacted_at timestamptz,
  family_id uuid references families on delete set null,
  student_id uuid references students on delete set null,
  created_at timestamptz not null default now()
);

create table enquiry_notes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references enquiries on delete cascade,
  author_id uuid references staff,
  body text not null,
  created_at timestamptz not null default now()
);

create table classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subject text,
  kind text check (kind in ('one_to_one','group')),
  mode text check (mode in ('online','in_person')),
  location text,
  gradefarm_link text,
  tutor_id uuid not null references staff,
  weekday smallint check (weekday between 0 and 6), -- 0 = Sunday, Adelaide time
  start_time time,
  duration_minutes int not null check (duration_minutes > 0),
  starts_on date not null,
  ends_on date,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  check ((weekday is null) = (start_time is null))
);

create table enrolments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students on delete cascade,
  class_id uuid not null references classes on delete cascade,
  starts_on date not null,
  ends_on date,
  pricing text check (pricing in ('per_lesson','per_term','hour_pack')),
  rate_cents int,
  term_fee_cents int,
  created_at timestamptz not null default now(),
  -- coalesce: a null rate must fail, not pass as "unknown"
  check (pricing is distinct from 'per_lesson' or coalesce(rate_cents, 0) > 0),
  check (pricing is distinct from 'per_term' or term_fee_cents >= 0)
);

create table enrolment_term_fees (
  enrolment_id uuid not null references enrolments on delete cascade,
  term_id uuid not null references terms on delete cascade,
  fee_cents int not null check (fee_cents >= 0),
  created_at timestamptz not null default now(),
  primary key (enrolment_id, term_id)
);

create table lessons (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references classes on delete cascade,
  tutor_id uuid not null references staff,
  scheduled_for timestamptz,
  starts_at timestamptz not null,
  duration_minutes int not null,
  mode text,
  location text,
  gradefarm_link text,
  is_trial boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled','happened','cancelled')),
  cancelled_by text check (cancelled_by in ('family','tutor','tt')),
  notice_at timestamptz,
  pay_tutor boolean,
  flags_overridden boolean not null default false,
  recorded_by uuid references staff,
  recorded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (class_id, scheduled_for)
);
create index lessons_starts_at_idx on lessons (starts_at);
create index lessons_tutor_starts_at_idx on lessons (tutor_id, starts_at);

create table lesson_students (
  lesson_id uuid not null references lessons on delete cascade,
  student_id uuid not null references students on delete cascade,
  attendance text check (attendance in ('present','absent')),
  notice_at timestamptz,
  charge boolean,
  created_at timestamptz not null default now(),
  primary key (lesson_id, student_id)
);

create table hour_packs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students on delete cascade,
  sold_on date not null,
  hours numeric(6,2) not null check (hours > 0),
  price_cents int not null check (price_cents >= 0),
  is_carry_over boolean not null default false,
  note text,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  received_on date not null,
  amount_cents int not null check (amount_cents > 0),
  method text not null default 'bank_transfer',
  reference text,
  note text,
  created_at timestamptz not null default now()
);

create table adjustments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  on_date date not null,
  kind text not null check (kind in ('opening_balance','charge','credit')),
  amount_cents int not null, -- positive = family owes more
  note text,
  created_at timestamptz not null default now(),
  check (kind <> 'credit' or amount_cents < 0),
  check (kind <> 'charge' or amount_cents > 0)
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  amount_cents int not null check (amount_cents > 0),
  gst_cents int not null default 0 check (gst_cents >= 0 and gst_cents <= amount_cents),
  category_id uuid not null references expense_categories,
  supplier text,
  note text,
  receipt_path text,
  created_at timestamptz not null default now()
);
