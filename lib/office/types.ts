// Row types for the back-office database. numeric -> number,
// date -> 'YYYY-MM-DD' string, timestamptz -> ISO string.

export type Stage = "new" | "contacted" | "trial_booked" | "enrolled" | "not_proceeding";
export type Pricing = "per_lesson" | "per_term" | "hour_pack";
export type LessonStatus = "scheduled" | "happened" | "cancelled";
export type CancelledBy = "family" | "tutor" | "tt";
export type ClassKind = "one_to_one" | "group";
export type Mode = "online" | "in_person";

export const STAGES: { value: Stage; label: string }[] = [
  { value: "new", label: "New enquiry" },
  { value: "contacted", label: "Contacted" },
  { value: "trial_booked", label: "Trial booked" },
  { value: "enrolled", label: "Enrolled" },
  { value: "not_proceeding", label: "Not proceeding" },
];

export interface Staff {
  id: string;
  role: "admin" | "tutor";
  full_name: string;
  email: string;
  phone: string | null;
  colour: string;
  on_costs_pct: number;
  active: boolean;
  created_at: string;
}

export interface StaffInvite {
  email: string;
  role: "admin" | "tutor";
  full_name: string;
  invited_at: string;
  created_at: string;
}

export interface TutorRate {
  id: string;
  tutor_id: string;
  hourly_cents: number;
  effective_from: string;
  created_at: string;
}

export interface Settings {
  id: 1;
  notice_hours: number;
  low_hours_threshold: number;
  stale_enquiry_days: number;
  gst_registered: boolean;
  created_at: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  created_at: string;
}

export interface Term {
  id: string;
  name: string;
  starts_on: string | null;
  ends_on: string | null;
  created_at: string;
}

export interface Family {
  id: string;
  parent_name: string;
  email: string | null;
  phone: string | null;
  other_contacts: string | null;
  notes: string | null;
  status: "prospective" | "active" | "inactive";
  created_at: string;
}

export interface Student {
  id: string;
  family_id: string;
  first_name: string;
  last_name: string | null;
  year_level: string | null;
  school: string | null;
  subjects: string | null;
  active: boolean;
  created_at: string;
}

export interface Enquiry {
  id: string;
  parent_name: string | null;
  student_first_name: string | null;
  year_level: string | null;
  school: string | null;
  subject: string | null;
  state: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  source: "website" | "phone" | "referral" | "other";
  stage: Stage;
  not_proceeding_reason: string | null;
  last_contacted_at: string | null;
  family_id: string | null;
  student_id: string | null;
  created_at: string;
}

export interface EnquiryNote {
  id: string;
  enquiry_id: string;
  author_id: string | null;
  body: string;
  created_at: string;
}

export interface Class {
  id: string;
  name: string;
  subject: string | null;
  kind: ClassKind | null;
  mode: Mode | null;
  location: string | null;
  gradefarm_link: string | null;
  tutor_id: string;
  /** 0 = Sunday, Adelaide time */
  weekday: number | null;
  /** HH:MM:SS */
  start_time: string | null;
  duration_minutes: number;
  starts_on: string;
  ends_on: string | null;
  archived: boolean;
  created_at: string;
}

export interface Enrolment {
  id: string;
  student_id: string;
  class_id: string;
  starts_on: string;
  ends_on: string | null;
  pricing: Pricing | null;
  rate_cents: number | null;
  term_fee_cents: number | null;
  created_at: string;
}

export interface EnrolmentTermFee {
  enrolment_id: string;
  term_id: string;
  fee_cents: number;
  created_at: string;
}

export interface Lesson {
  id: string;
  class_id: string | null;
  tutor_id: string;
  scheduled_for: string | null;
  starts_at: string;
  duration_minutes: number;
  mode: string | null;
  location: string | null;
  gradefarm_link: string | null;
  is_trial: boolean;
  status: LessonStatus;
  cancelled_by: CancelledBy | null;
  notice_at: string | null;
  pay_tutor: boolean | null;
  flags_overridden: boolean;
  recorded_by: string | null;
  recorded_at: string | null;
  created_at: string;
}

export interface LessonStudent {
  lesson_id: string;
  student_id: string;
  attendance: "present" | "absent" | null;
  notice_at: string | null;
  charge: boolean | null;
  created_at: string;
}

export interface HourPack {
  id: string;
  student_id: string;
  sold_on: string;
  hours: number;
  price_cents: number;
  is_carry_over: boolean;
  note: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  family_id: string;
  received_on: string;
  amount_cents: number;
  method: string;
  reference: string | null;
  note: string | null;
  created_at: string;
}

export interface Adjustment {
  id: string;
  family_id: string;
  on_date: string;
  kind: "opening_balance" | "charge" | "credit";
  /** positive = family owes more */
  amount_cents: number;
  note: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  spent_on: string;
  amount_cents: number;
  gst_cents: number;
  category_id: string;
  supplier: string | null;
  note: string | null;
  receipt_path: string | null;
  created_at: string;
}
