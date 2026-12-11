import type { SupabaseClient } from "@supabase/supabase-js";
import { adelaideDate } from "../time";
import type { Staff, TutorRate } from "../types";

/** Rate with the latest effective_from <= today (Adelaide). */
export function currentRate(rates: Pick<TutorRate, "hourly_cents" | "effective_from">[], today = adelaideDate(new Date().toISOString())): number | null {
  let best: Pick<TutorRate, "hourly_cents" | "effective_from"> | null = null;
  for (const r of rates) {
    if (r.effective_from <= today && (!best || r.effective_from > best.effective_from)) best = r;
  }
  return best ? best.hourly_cents : null;
}

/** Picker label: active admins can teach too, and are marked as such. */
export function tutorLabel(t: Pick<Staff, "full_name" | "role">): string {
  return t.role === "admin" ? `${t.full_name} (admin)` : t.full_name;
}

/**
 * Tutors with their current rate. With includeAdmins, active admins are listed as well, for
 * pickers where the owner may teach (class tutor, cover, trial, calendar filter, pay).
 */
export async function listTutors(
  supabase: SupabaseClient, opts: { includeAdmins?: boolean } = {},
): Promise<(Staff & { currentRateCents: number | null })[]> {
  const base = supabase.from("staff").select("*");
  const filtered = opts.includeAdmins ? base.or("role.eq.tutor,and(role.eq.admin,active.eq.true)") : base.eq("role", "tutor");
  const [{ data: staff, error: e1 }, { data: rates, error: e2 }] = await Promise.all([
    filtered.order("full_name"),
    supabase.from("tutor_rates").select("*"),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const today = adelaideDate(new Date().toISOString());
  return ((staff ?? []) as Staff[]).map((s) => ({
    ...s,
    currentRateCents: currentRate(((rates ?? []) as TutorRate[]).filter((r) => r.tutor_id === s.id), today),
  }));
}
