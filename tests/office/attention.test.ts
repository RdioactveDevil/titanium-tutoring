import { describe, expect, it } from "vitest";
import { needsAttention } from "../../lib/office/attention";
import type { MoneyInput } from "../../lib/office/money";
import type { Enquiry, Settings } from "../../lib/office/types";

const NOW = "2026-12-10T03:00:00Z";
const settings: Settings = { id: 1, notice_hours: 24, low_hours_threshold: 2, stale_enquiry_days: 7, gst_registered: false, created_at: NOW };

type Input = MoneyInput & { settings: Settings; enquiries: Enquiry[]; now: string; inactiveStudentIds?: string[] };
function base(over: Partial<Input> = {}): Input {
  return {
    today: "2026-12-10", gstRegistered: false, students: [], classes: [], enrolments: [], terms: [], termFees: [],
    lessons: [], lessonStudents: [], hourPacks: [], payments: [], adjustments: [], rates: [], staff: [],
    settings, enquiries: [], now: NOW, ...over,
  };
}
const lesson = (id: string, starts_at: string, status: "scheduled" | "happened" | "cancelled" = "scheduled", dur = 60) =>
  ({ id, class_id: null, tutor_id: "t1", starts_at, duration_minutes: dur, status, pay_tutor: null, is_trial: false });
const enq = (id: string, over: Partial<Enquiry> = {}): Enquiry =>
  ({ id, parent_name: "P", student_first_name: "S", stage: "new", last_contacted_at: null, created_at: "2026-12-01T03:00:00Z", ...over }) as Enquiry;
const adj = (id: string, family_id: string, amount_cents: number) =>
  ({ id, family_id, on_date: "2026-12-01", kind: "charge" as const, amount_cents, note: null, created_at: NOW });
const pack = (id: string, student_id: string, hours: number) =>
  ({ id, student_id, sold_on: "2026-12-01", hours, price_cents: 0, is_carry_over: true, note: null, created_at: NOW });

describe("needsAttention", () => {
  it("lists scheduled lessons that ended before now, oldest first, and a lesson that ended one minute ago", () => {
    const r = needsAttention(base({
      lessons: [
        lesson("b", "2026-12-10T01:59:00Z"), // 60 min -> ended 02:59, one minute before now (03:00)
        lesson("a", "2026-12-05T01:00:00Z"),
        lesson("future", "2026-12-10T02:30:00Z"), // ends 03:30
        lesson("ending-now", "2026-12-10T02:00:00Z"), // ends exactly now: not yet unrecorded
        lesson("done", "2026-12-01T01:00:00Z", "happened"),
        lesson("cancelled", "2026-12-01T01:00:00Z", "cancelled"),
      ],
    }));
    expect(r.unrecordedLessons).toEqual(["a", "b"]);
  });

  it("lists owing families, largest first, ties by id, including payment-only and adjustment-only families", () => {
    const r = needsAttention(base({
      students: [{ id: "s1", family_id: "f1" }],
      adjustments: [adj("a1", "f1", 5000), adj("a2", "f2", 20000), adj("a3", "f3", 5000), adj("a4", "f4", 1000)],
      payments: [
        { id: "p1", family_id: "f4", received_on: "2026-12-02", amount_cents: 1000, method: "cash", reference: null, note: null, created_at: NOW },
        { id: "p2", family_id: "f5", received_on: "2026-12-02", amount_cents: 500, method: "cash", reference: null, note: null, created_at: NOW },
      ],
    }));
    expect(r.owingFamilies).toEqual([
      { familyId: "f2", owingCents: 20000 },
      { familyId: "f1", owingCents: 5000 },
      { familyId: "f3", owingCents: 5000 },
    ]);
  });

  it("splits low hours (0 <= h <= threshold, ascending) from overdrawn (h < 0)", () => {
    const r = needsAttention(base({
      students: ["s1", "s2", "s3", "s4", "s5"].map((id) => ({ id, family_id: "f" })),
      hourPacks: [pack("1", "s1", 1.5), pack("2", "s2", 0), pack("3", "s3", 2), pack("4", "s4", 2.5), pack("5", "s5", -1)],
    }));
    expect(r.lowHours).toEqual([{ studentId: "s2", hours: 0 }, { studentId: "s1", hours: 1.5 }, { studentId: "s3", hours: 2 }]);
    expect(r.overdrawn).toEqual([{ studentId: "s5", hours: -1 }]);
  });

  it("flags stale enquiries only past the cutoff (7 days exactly is not stale, 8 is)", () => {
    const r = needsAttention(base({
      enquiries: [
        enq("seven", { last_contacted_at: "2026-12-03T03:00:00Z" }),
        enq("eight", { last_contacted_at: "2026-12-02T03:00:00Z" }),
        enq("older", { stage: "contacted", last_contacted_at: null, created_at: "2026-11-01T00:00:00Z" }),
        enq("enrolled", { stage: "enrolled", last_contacted_at: "2026-10-01T00:00:00Z" }),
        enq("np", { stage: "not_proceeding", last_contacted_at: "2026-10-01T00:00:00Z" }),
        enq("trial", { stage: "trial_booked", last_contacted_at: "2026-12-01T00:00:00Z" }),
      ],
    }));
    expect(r.staleEnquiries).toEqual(["older", "trial", "eight"]);
  });

  it("ignores students without hour packs or an hour_pack enrolment, and inactive students", () => {
    const enrol = (id: string, student_id: string, pricing: "per_term" | "hour_pack") =>
      ({ id, student_id, class_id: "c1", starts_on: "2026-01-01", ends_on: null, pricing, rate_cents: null, term_fee_cents: 1000, created_at: NOW });
    const r = needsAttention(base({
      students: ["term", "none", "enrolOnly", "gone"].map((id) => ({ id, family_id: "f" })),
      enrolments: [enrol("e1", "term", "per_term"), enrol("e2", "enrolOnly", "hour_pack")],
      hourPacks: [pack("1", "gone", 1)],
      inactiveStudentIds: ["gone"],
    }));
    expect(r.lowHours).toEqual([{ studentId: "enrolOnly", hours: 0 }]);
    expect(r.overdrawn).toEqual([]);
  });
});
