import type { SupabaseClient } from "@supabase/supabase-js";
import { adelaideDate } from "../time";
import type { Class, Enrolment, EnrolmentTermFee, Staff, Student, Term } from "../types";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Wednesday 16:00" or "Ad hoc". */
export function scheduleLabel(c: Pick<Class, "weekday" | "start_time">): string {
  if (c.weekday === null || c.start_time === null) return "Ad hoc";
  return `${WEEKDAYS[c.weekday]} ${c.start_time.slice(0, 5)}`;
}

export type ClassListRow = Class & { tutor_name: string | null; enrolled: number };

/** Classes with tutor name and the number of students currently enrolled (not ended before today). */
export async function listClasses(supabase: SupabaseClient, opts: { includeArchived?: boolean } = {}): Promise<ClassListRow[]> {
  let q = supabase.from("classes").select("*, enrolments(id, starts_on, ends_on)").order("name");
  if (!opts.includeArchived) q = q.eq("archived", false);
  const [{ data, error }, { data: staff, error: sErr }] = await Promise.all([q, supabase.from("staff").select("id, full_name")]);
  if (error) throw error;
  if (sErr) throw sErr;
  const names = new Map(((staff ?? []) as Pick<Staff, "id" | "full_name">[]).map((s) => [s.id, s.full_name]));
  const today = adelaideDate(new Date().toISOString());
  type Raw = Class & { enrolments: Pick<Enrolment, "id" | "starts_on" | "ends_on">[] };
  return ((data ?? []) as Raw[]).map(({ enrolments, ...c }) => ({
    ...c,
    tutor_name: names.get(c.tutor_id) ?? null,
    enrolled: (enrolments ?? []).filter((e) => e.starts_on <= today && (e.ends_on === null || e.ends_on >= today)).length,
  }));
}

export type EnrolmentRow = Enrolment & { student_name: string; family_name: string | null; term_fees: EnrolmentTermFee[] };
export type StudentOption = { id: string; label: string };
export type ClassDetail = {
  cls: Class;
  enrolments: EnrolmentRow[];
  terms: Term[];
  studentOptions: StudentOption[];
};

const fullName = (s: Pick<Student, "first_name" | "last_name">) => [s.first_name, s.last_name].filter(Boolean).join(" ");

/** One class with its enrolments (student, family, term-fee overrides), terms and active students for the picker. Null if missing. */
export async function getClassDetail(supabase: SupabaseClient, id: string): Promise<ClassDetail | null> {
  const { data: cls, error } = await supabase.from("classes").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!cls) return null;

  const [enrRes, termRes, stuRes] = await Promise.all([
    supabase
      .from("enrolments")
      .select("*, students(first_name, last_name, families(parent_name)), enrolment_term_fees(*)")
      .eq("class_id", id)
      .order("starts_on"),
    supabase.from("terms").select("*").order("starts_on"),
    supabase.from("students").select("id, first_name, last_name, families(parent_name)").eq("active", true).order("first_name"),
  ]);
  if (enrRes.error) throw enrRes.error;
  if (termRes.error) throw termRes.error;
  if (stuRes.error) throw stuRes.error;

  type RawE = Enrolment & {
    students: (Pick<Student, "first_name" | "last_name"> & { families: { parent_name: string } | null }) | null;
    enrolment_term_fees: EnrolmentTermFee[];
  };
  const enrolments: EnrolmentRow[] = ((enrRes.data ?? []) as unknown as RawE[]).map(({ students, enrolment_term_fees, ...e }) => ({
    ...e,
    student_name: students ? fullName(students) : "Unknown student",
    family_name: students?.families?.parent_name ?? null,
    term_fees: enrolment_term_fees ?? [],
  }));

  type RawS = Pick<Student, "id" | "first_name" | "last_name"> & { families: { parent_name: string } | null };
  const studentOptions = ((stuRes.data ?? []) as unknown as RawS[]).map((s) => ({
    id: s.id,
    label: `${fullName(s)}${s.families ? ` (${s.families.parent_name})` : ""}`,
  }));

  return { cls: cls as Class, enrolments, terms: (termRes.data ?? []) as Term[], studentOptions };
}
