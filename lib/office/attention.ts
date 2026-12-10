import { familyLedger, hoursLeft, type MoneyInput } from "./money";
import type { Enquiry, Settings } from "./types";

const DAY_MS = 86_400_000;
const STALE_STAGES = new Set(["new", "contacted", "trial_booked"]);
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export interface Attention {
  unrecordedLessons: string[];
  owingFamilies: { familyId: string; owingCents: number }[];
  lowHours: { studentId: string; hours: number }[];
  overdrawn: { studentId: string; hours: number }[];
  staleEnquiries: string[];
}

/** What the admin should look at today. Pure; every list is deterministic (ties broken by id). */
export function needsAttention(input: MoneyInput & { settings: Settings; enquiries: Enquiry[]; now: string; inactiveStudentIds?: string[] }): Attention {
  const now = Date.parse(input.now);

  const unrecordedLessons = input.lessons
    .filter((l) => l.status === "scheduled" && Date.parse(l.starts_at) + l.duration_minutes * 60_000 < now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at) || cmp(a.id, b.id))
    .map((l) => l.id);

  const familyIds = new Set<string>([
    ...input.students.map((s) => s.family_id),
    ...input.payments.map((p) => p.family_id),
    ...input.adjustments.map((a) => a.family_id),
  ]);
  const owingFamilies = [...familyIds]
    .map((familyId) => ({ familyId, owingCents: familyLedger(input, familyId).owingCents }))
    .filter((f) => f.owingCents > 0)
    .sort((a, b) => b.owingCents - a.owingCents || cmp(a.familyId, b.familyId));

  // Only students who track hours: they have a pack or an hour_pack enrolment (same rule as the family page).
  const tracksHours = new Set([
    ...input.hourPacks.map((p) => p.student_id),
    ...input.enrolments.filter((e) => e.pricing === "hour_pack").map((e) => e.student_id),
  ]);
  const inactive = new Set(input.inactiveStudentIds ?? []);
  const hours = [...hoursLeft(input)].filter(([id]) => tracksHours.has(id) && !inactive.has(id)).map(([studentId, h]) => ({ studentId, hours: h }));
  const byHours = (a: { studentId: string; hours: number }, b: { studentId: string; hours: number }) =>
    a.hours - b.hours || cmp(a.studentId, b.studentId);
  const lowHours = hours.filter((h) => h.hours >= 0 && h.hours <= input.settings.low_hours_threshold).sort(byHours);
  const overdrawn = hours.filter((h) => h.hours < 0).sort(byHours);

  const cutoff = now - input.settings.stale_enquiry_days * DAY_MS;
  const lastTouch = (e: Enquiry) => Date.parse(e.last_contacted_at ?? e.created_at);
  const staleEnquiries = input.enquiries
    .filter((e) => STALE_STAGES.has(e.stage) && lastTouch(e) < cutoff)
    .sort((a, b) => lastTouch(a) - lastTouch(b) || cmp(a.id, b.id))
    .map((e) => e.id);

  return { unrecordedLessons, owingFamilies, lowHours, overdrawn, staleEnquiries };
}
