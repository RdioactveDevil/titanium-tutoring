import { describe, expect, it } from "vitest";
import { familyLedger, hoursLeft, lessonStudentValues, worth, type MoneyInput } from "../../lib/office/money";

const NOW = "2026-01-01T00:00:00Z";
const pad = (n: number, w = 4) => String(n).padStart(w, "0");

/** ~1 year of data: 60 families, 120 students, 6000 lesson_students across all three pricings. */
function bigInput(): MoneyInput {
  const input: MoneyInput = {
    today: "2027-12-31", gstRegistered: false, students: [], classes: [], enrolments: [], terms: [], termFees: [],
    lessons: [], lessonStudents: [], hourPacks: [], payments: [], adjustments: [], rates: [], staff: [{ id: "t1", on_costs_pct: 10 }],
  };
  input.rates.push({ id: "r1", tutor_id: "t1", hourly_cents: 4000, effective_from: "2026-01-01", created_at: NOW });
  for (let q = 0; q < 4; q++) {
    const m = pad(q * 3 + 1, 2);
    input.terms.push({ id: `term${q}`, name: `Term ${q + 1}`, starts_on: `2027-${m}-01`, ends_on: `2027-${pad(q * 3 + 3, 2)}-28`, created_at: NOW });
  }
  const pricings = ["per_lesson", "per_term", "hour_pack"] as const;
  for (let f = 0; f < 60; f++) {
    const fid = `f${pad(f)}`;
    input.payments.push({ id: `p${pad(f)}`, family_id: fid, received_on: "2027-02-01", amount_cents: 10000, method: "bank_transfer", reference: null, note: null, created_at: NOW });
    input.adjustments.push({ id: `a${pad(f)}`, family_id: fid, on_date: "2027-01-01", kind: "opening_balance", amount_cents: 500, note: null, created_at: NOW });
    for (let k = 0; k < 2; k++) {
      const n = f * 2 + k;
      const sid = `s${pad(n)}`;
      const cid = `c${pad(n)}`;
      const pricing = pricings[n % 3];
      input.students.push({ id: sid, family_id: fid });
      input.classes.push({ id: cid, tutor_id: "t1" });
      input.enrolments.push({
        id: `e${pad(n)}`, student_id: sid, class_id: cid, starts_on: "2027-01-01", ends_on: null, pricing,
        rate_cents: pricing === "per_lesson" ? 7000 : null, term_fee_cents: pricing === "per_term" ? 60000 : null, created_at: NOW,
      });
      if (pricing === "per_term") input.termFees.push({ enrolment_id: `e${pad(n)}`, term_id: "term1", fee_cents: 50000, created_at: NOW });
      if (pricing === "hour_pack") {
        input.hourPacks.push({ id: `h${pad(n)}a`, student_id: sid, sold_on: "2027-01-01", hours: 20, price_cents: 120000, is_carry_over: false, note: null, created_at: NOW });
        input.hourPacks.push({ id: `h${pad(n)}b`, student_id: sid, sold_on: "2027-06-01", hours: 20, price_cents: 110000, is_carry_over: n % 2 === 0, note: null, created_at: NOW });
      }
      for (let w = 0; w < 50; w++) {
        const lid = `l${pad(n)}-${pad(w, 2)}`;
        const day = new Date(Date.UTC(2027, 0, 4) + w * 7 * 86400000).toISOString().slice(0, 10);
        input.lessons.push({ id: lid, class_id: cid, tutor_id: "t1", starts_at: `${day}T06:30:00Z`, duration_minutes: 60, status: "happened", pay_tutor: true, is_trial: false });
        input.lessonStudents.push({ lesson_id: lid, student_id: sid, charge: w % 10 === 3 ? false : true });
      }
    }
  }
  return input;
}

describe("money engine performance", () => {
  it("familyLedger gives identical results on repeated calls and across fresh inputs", () => {
    const a = bigInput();
    const first = a.students.filter((_, i) => i % 2 === 0).map((s) => familyLedger(a, s.family_id));
    const again = a.students.filter((_, i) => i % 2 === 0).map((s) => familyLedger(a, s.family_id));
    expect(again).toEqual(first);
    const fresh = bigInput();
    expect(fresh.students.filter((_, i) => i % 2 === 0).map((s) => familyLedger(fresh, s.family_id))).toEqual(first);
    expect(lessonStudentValues(a)).toEqual(lessonStudentValues(fresh));
    expect(hoursLeft(a)).toEqual(hoursLeft(fresh));
    expect(worth(a, "student", "2027-01-01", "2027-12-31")).toEqual(worth(fresh, "student", "2027-01-01", "2027-12-31"));
  });

  it("a changed array on the same input object is not served from a stale cache", () => {
    const a = bigInput();
    const before = familyLedger(a, "f0000").owingCents;
    a.lessonStudents = a.lessonStudents.map((r) => (r.student_id === "s0000" ? { ...r, charge: false } : r));
    expect(familyLedger(a, "f0000").owingCents).toBeLessThan(before);
  });

  it("ledgers for 60 families over 6000 lesson_students take well under a second", () => {
    const input = bigInput();
    expect(input.lessonStudents).toHaveLength(6000);
    const t0 = performance.now();
    const owing = new Map(Array.from({ length: 60 }, (_, f) => [`f${pad(f)}`, familyLedger(input, `f${pad(f)}`).owingCents]));
    hoursLeft(input);
    const ms = performance.now() - t0;
    expect(owing.size).toBe(60);
    expect(ms).toBeLessThan(1000);
  });
});
