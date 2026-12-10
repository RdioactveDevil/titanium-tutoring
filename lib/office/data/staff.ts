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

export async function listTutors(supabase: SupabaseClient): Promise<(Staff & { currentRateCents: number | null })[]> {
  const [{ data: staff, error: e1 }, { data: rates, error: e2 }] = await Promise.all([
    supabase.from("staff").select("*").eq("role", "tutor").order("full_name"),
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
