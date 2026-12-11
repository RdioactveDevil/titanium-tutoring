import type { SupabaseClient } from "@supabase/supabase-js";
import { endOpenPlan } from "../enrolment";

/**
 * Ends the open enrolments matching `filter` today (Adelaide): started ones get ends_on = today,
 * not-yet-started ones are removed. Then re-syncs the lessons of every affected class that is
 * not archived, so the students leave future lessons. Returns an error message, or null.
 * Admin only: call after requireAdmin().
 */
export async function endOpenEnrolments(
  supabase: SupabaseClient,
  filter: { classId: string } | { studentIds: string[] },
  today: string,
): Promise<string | null> {
  if ("studentIds" in filter && filter.studentIds.length === 0) return null;
  let q = supabase.from("enrolments").select("id, class_id, starts_on, ends_on").or(`ends_on.is.null,ends_on.gt.${today}`);
  q = "classId" in filter ? q.eq("class_id", filter.classId) : q.in("student_id", filter.studentIds);
  const { data, error } = await q;
  if (error) return "Could not end the current enrolments. Please try again.";
  const rows = (data ?? []) as { id: string; class_id: string; starts_on: string; ends_on: string | null }[];
  if (rows.length === 0) return null;

  const plan = endOpenPlan(rows, today);
  if (plan.end.length) {
    const { error: uErr } = await supabase.from("enrolments").update({ ends_on: today }).in("id", plan.end);
    if (uErr) return "Could not end the current enrolments. Please try again.";
  }
  if (plan.remove.length) {
    const { error: dErr } = await supabase.from("enrolments").delete().in("id", plan.remove);
    if (dErr) return "Could not remove enrolments that had not started yet. Please try again.";
  }

  const classIds = [...new Set(rows.map((r) => r.class_id))];
  const { data: live, error: cErr } = await supabase.from("classes").select("id").in("id", classIds).eq("archived", false);
  if (cErr) return "The enrolments were ended, but the class lessons could not be updated. Use Sync lessons on each class page.";
  for (const c of (live ?? []) as { id: string }[]) {
    const { error: sErr } = await supabase.rpc("sync_class_lessons", { p_class_id: c.id });
    if (sErr) return "The enrolments were ended, but the class lessons could not be updated. Use Sync lessons on each class page.";
  }
  return null;
}
