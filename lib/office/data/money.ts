import type { SupabaseClient } from "@supabase/supabase-js";
import type { MoneyInput } from "../money";
import { adelaideDate } from "../time";
import type { Adjustment, Enrolment, EnrolmentTermFee, HourPack, Payment, Settings, Term, TutorRate } from "../types";

const PAGE = 1000;

/** Fetches every row of a table in pages (PostgREST caps a single response at 1000 rows). Throws on any error. */
export async function all<T>(supabase: SupabaseClient, table: string, columns: string, order: string[]): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    // Order on a unique key (the id or the full composite primary key) so pages never overlap or skip rows.
    let q = supabase.from(table).select(columns);
    for (const col of order) q = q.order(col);
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) throw error;
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/** Loads everything the money engine needs. Admin only: call after requireAdmin(). Throws on any query error. */
export async function loadMoneyInput(supabase: SupabaseClient, today: string = adelaideDate(new Date().toISOString())): Promise<MoneyInput> {
  const [students, classes, enrolments, terms, termFees, lessons, lessonStudents, hourPacks, payments, adjustments, rates, staff, settings] = await Promise.all([
    all<MoneyInput["students"][number]>(supabase, "students", "id, family_id", ["id"]),
    all<MoneyInput["classes"][number]>(supabase, "classes", "id, tutor_id", ["id"]),
    all<Enrolment>(supabase, "enrolments", "id, student_id, class_id, starts_on, ends_on, pricing, rate_cents, term_fee_cents, created_at", ["id"]),
    all<Term>(supabase, "terms", "id, name, starts_on, ends_on, created_at", ["id"]),
    all<EnrolmentTermFee>(supabase, "enrolment_term_fees", "enrolment_id, term_id, fee_cents, created_at", ["enrolment_id", "term_id"]),
    all<MoneyInput["lessons"][number]>(supabase, "lessons", "id, class_id, tutor_id, starts_at, duration_minutes, status, pay_tutor, is_trial", ["id"]),
    all<MoneyInput["lessonStudents"][number]>(supabase, "lesson_students", "lesson_id, student_id, charge", ["lesson_id", "student_id"]),
    all<HourPack>(supabase, "hour_packs", "id, student_id, sold_on, hours, price_cents, is_carry_over, note, created_at", ["id"]),
    all<Payment>(supabase, "payments", "id, family_id, received_on, amount_cents, method, reference, note, created_at", ["id"]),
    all<Adjustment>(supabase, "adjustments", "id, family_id, on_date, kind, amount_cents, note, created_at", ["id"]),
    all<TutorRate>(supabase, "tutor_rates", "id, tutor_id, hourly_cents, effective_from, created_at", ["id"]),
    all<MoneyInput["staff"][number]>(supabase, "staff", "id, on_costs_pct", ["id"]),
    supabase.from("settings").select("gst_registered, low_hours_threshold").eq("id", 1).single(),
  ]);
  if (settings.error) throw settings.error;
  const s = settings.data as Pick<Settings, "gst_registered" | "low_hours_threshold">;
  return {
    today, gstRegistered: s.gst_registered, students, classes, enrolments, terms, termFees, lessons, lessonStudents,
    hourPacks: hourPacks.map((p) => ({ ...p, hours: Number(p.hours) })),
    payments, adjustments, rates, staff,
  };
}

export async function loadLowHoursThreshold(supabase: SupabaseClient): Promise<number> {
  const { data, error } = await supabase.from("settings").select("low_hours_threshold").eq("id", 1).single();
  if (error) throw error;
  return Number((data as Pick<Settings, "low_hours_threshold">).low_hours_threshold);
}

/**
 * Builds a MoneyInput from only what a tutor may read (their own lessons, rates and staff row).
 * Every other array is empty. Throws on any query error.
 */
export async function loadTutorPayInput(supabase: SupabaseClient, tutorId: string, today: string = adelaideDate(new Date().toISOString())): Promise<MoneyInput> {
  const [lessons, rates, staff] = await Promise.all([
    supabase.from("lessons").select("id, class_id, tutor_id, starts_at, duration_minutes, status, pay_tutor, is_trial").eq("tutor_id", tutorId).order("id"),
    supabase.from("tutor_rates").select("id, tutor_id, hourly_cents, effective_from, created_at").eq("tutor_id", tutorId).order("id"),
    supabase.from("staff").select("id, on_costs_pct").eq("id", tutorId),
  ]);
  if (lessons.error) throw lessons.error;
  if (rates.error) throw rates.error;
  if (staff.error) throw staff.error;
  return {
    today, gstRegistered: false, students: [], classes: [], enrolments: [], terms: [], termFees: [],
    lessons: (lessons.data ?? []) as MoneyInput["lessons"],
    lessonStudents: [], hourPacks: [], payments: [], adjustments: [],
    rates: (rates.data ?? []) as TutorRate[],
    staff: (staff.data ?? []) as MoneyInput["staff"],
  };
}
