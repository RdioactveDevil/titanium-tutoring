import type { SupabaseClient } from "@supabase/supabase-js";
import type { Adjustment, Enrolment, Family, Student } from "../types";

export type EnrolmentWithClass = Enrolment & { class_name: string | null };
export type StudentWithEnrolments = Student & { enrolments: EnrolmentWithClass[] };
export type FamilyDetail = {
  family: Family;
  students: StudentWithEnrolments[];
  enquiry: { id: string; parent_name: string | null; stage: string } | null;
  adjustments: Adjustment[];
};

export type FamilyStatusFilter = "active" | "prospective" | "inactive" | "all";
export const STATUS_FILTERS: FamilyStatusFilter[] = ["active", "prospective", "inactive", "all"];

export type FamilyListRow = Family & { students: Pick<Student, "id" | "first_name" | "last_name" | "active">[] };

/** Families (with their students) filtered by status and a case-insensitive search, done in JS so user input never touches a PostgREST filter. */
export async function listFamilies(supabase: SupabaseClient, opts: { q?: string; status?: FamilyStatusFilter } = {}): Promise<FamilyListRow[]> {
  let query = supabase.from("families").select("*, students(id, first_name, last_name, active)").order("parent_name");
  if (opts.status && opts.status !== "all") query = query.eq("status", opts.status);
  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []) as FamilyListRow[];
  const q = (opts.q ?? "").trim().toLowerCase();
  if (!q) return rows;
  const has = (v: string | null | undefined) => (v ?? "").toLowerCase().includes(q);
  return rows.filter(
    (f) => has(f.parent_name) || has(f.email) || has(f.phone) || f.students.some((s) => has(s.first_name) || has(s.last_name)),
  );
}

/** One family with students, their enrolments (with class names), linked enquiry and adjustments. Null if not found. */
export async function getFamily(supabase: SupabaseClient, id: string): Promise<FamilyDetail | null> {
  const { data: family, error } = await supabase.from("families").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!family) return null;

  const [studentsRes, enquiryRes, adjRes] = await Promise.all([
    supabase.from("students").select("*, enrolments(*, classes(name))").eq("family_id", id).order("created_at"),
    supabase.from("enquiries").select("id, parent_name, stage").eq("family_id", id).limit(1).maybeSingle(),
    supabase.from("adjustments").select("*").eq("family_id", id).order("on_date", { ascending: false }).order("created_at", { ascending: false }),
  ]);
  if (studentsRes.error) throw studentsRes.error;
  if (enquiryRes.error) throw enquiryRes.error;
  if (adjRes.error) throw adjRes.error;

  type Raw = Student & { enrolments: (Enrolment & { classes: { name: string } | null })[] };
  const students: StudentWithEnrolments[] = ((studentsRes.data ?? []) as Raw[]).map((s) => ({
    ...s,
    enrolments: (s.enrolments ?? [])
      .map(({ classes, ...e }) => ({ ...e, class_name: classes?.name ?? null }))
      .sort((a, b) => b.starts_on.localeCompare(a.starts_on)),
  }));

  return {
    family: family as Family,
    students,
    enquiry: (enquiryRes.data as FamilyDetail["enquiry"]) ?? null,
    adjustments: (adjRes.data ?? []) as Adjustment[],
  };
}
