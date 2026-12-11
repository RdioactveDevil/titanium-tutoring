import { describe, expect, it } from "vitest";
import {
  cashByMonth,
  familyLedger,
  gstPart,
  hoursLeft,
  lessonStudentValues,
  tutorPay,
  worth,
  type MoneyInput,
} from "../../lib/office/money";

const NOW = "2026-01-01T00:00:00Z";

function fixture(over: Partial<MoneyInput> = {}): MoneyInput {
  return {
    today: "2027-12-31",
    gstRegistered: false,
    students: [{ id: "s1", family_id: "f1" }],
    classes: [{ id: "c1", tutor_id: "t1" }],
    enrolments: [],
    terms: [],
    termFees: [],
    lessons: [],
    lessonStudents: [],
    hourPacks: [],
    payments: [],
    adjustments: [],
    rates: [],
    staff: [{ id: "t1", on_costs_pct: 0 }],
    ...over,
  };
}

function enrol(o: Partial<MoneyInput["enrolments"][number]> = {}): MoneyInput["enrolments"][number] {
  return {
    id: "e1", student_id: "s1", class_id: "c1", starts_on: "2027-01-01", ends_on: null,
    pricing: "per_lesson", rate_cents: 7000, term_fee_cents: null, created_at: NOW, ...o,
  };
}

function lesson(id: string, startsAt: string, o: Partial<MoneyInput["lessons"][number]> = {}): MoneyInput["lessons"][number] {
  return {
    id, class_id: "c1", tutor_id: "t1", starts_at: startsAt, duration_minutes: 60,
    status: "happened", pay_tutor: true, is_trial: false, ...o,
  };
}

function ls(lessonId: string, charge: boolean | null, studentId = "s1"): MoneyInput["lessonStudents"][number] {
  return { lesson_id: lessonId, student_id: studentId, charge };
}

function pack(id: string, soldOn: string, hours: number, priceCents: number, studentId = "s1"): MoneyInput["hourPacks"][number] {
  return { id, student_id: studentId, sold_on: soldOn, hours, price_cents: priceCents, is_carry_over: false, note: null, created_at: NOW };
}

function payment(id: string, on: string, amt: number): MoneyInput["payments"][number] {
  return { id, family_id: "f1", received_on: on, amount_cents: amt, method: "bank", reference: null, note: null, created_at: NOW };
}

function adj(id: string, on: string, kind: MoneyInput["adjustments"][number]["kind"], amt: number): MoneyInput["adjustments"][number] {
  return { id, family_id: "f1", on_date: on, kind, amount_cents: amt, note: null, created_at: NOW };
}

const term1 = { id: "term1", name: "T1", starts_on: "2027-02-01", ends_on: "2027-04-09", created_at: NOW };

// Weekly lessons, Tuesdays 10:00 Adelaide (~ 00:30Z), all in Term 1 2027.
function tenLessons(n = 10, charges: (boolean | null)[] = []) {
  const lessons: MoneyInput["lessons"] = [];
  const lessonStudents: MoneyInput["lessonStudents"] = [];
  for (let i = 0; i < n; i++) {
    const day = String(2 + i).padStart(2, "0"); // Feb 2..11 range, plain days
    lessons.push(lesson(`l${i + 1}`, `2027-02-${day}T00:30:00Z`));
    lessonStudents.push(ls(`l${i + 1}`, charges[i] === undefined ? true : charges[i]));
  }
  return { lessons, lessonStudents };
}

describe("per lesson", () => {
  const input = fixture({
    enrolments: [enrol()],
    lessons: [lesson("l1", "2027-03-02T00:30:00Z"), lesson("l2", "2027-03-09T00:30:00Z"), lesson("l3", "2027-03-16T00:30:00Z")],
    lessonStudents: [ls("l1", true), ls("l2", true), ls("l3", true)],
  });
  it("3 charged lessons at $70 -> value 21000, owing 21000, 1000 after a $200 payment", () => {
    const vals = lessonStudentValues(input);
    expect(vals.map((v) => v.valueCents)).toEqual([7000, 7000, 7000]);
    expect(vals.reduce((a, v) => a + v.valueCents, 0)).toBe(21000);
    expect(familyLedger(input, "f1").owingCents).toBe(21000);
    const paid = familyLedger({ ...input, payments: [payment("p1", "2027-03-20", 20000)] }, "f1");
    expect(paid.chargedCents).toBe(21000);
    expect(paid.paidCents).toBe(20000);
    expect(paid.owingCents).toBe(1000);
    expect(paid.entries.some((e) => e.kind === "payment" && e.amountCents === 20000)).toBe(true);
  });
});

describe("per term", () => {
  const base = { enrolments: [enrol({ pricing: "per_term", rate_cents: null, term_fee_cents: 65000 })], terms: [term1] };

  it("$650 over 10 lessons -> each 6500", () => {
    const { lessons, lessonStudents } = tenLessons();
    const vals = lessonStudentValues(fixture({ ...base, lessons, lessonStudents }));
    expect(vals).toHaveLength(10);
    expect(vals.every((v) => v.valueCents === 6500)).toBe(true);
  });

  it("one cancelled-no-charge -> 9 lessons, 7223/7222 summing to 65000", () => {
    const charges = [true, true, false, true, true, true, true, true, true, true];
    const { lessons, lessonStudents } = tenLessons(10, charges);
    const vals = lessonStudentValues(fixture({ ...base, lessons, lessonStudents }));
    expect(vals).toHaveLength(9);
    expect(vals.map((v) => v.valueCents)).toEqual([7223, 7223, 7222, 7222, 7222, 7222, 7222, 7222, 7222]);
    expect(vals.reduce((a, v) => a + v.valueCents, 0)).toBe(65000);
  });

  it("future unrecorded lessons count in the split but do not appear", () => {
    const { lessons, lessonStudents } = tenLessons(10, [true, true, true, true, true, null, null, null, null, null]);
    const vals = lessonStudentValues(fixture({ ...base, lessons, lessonStudents }));
    expect(vals).toHaveLength(5);
    expect(vals.every((v) => v.valueCents === 6500)).toBe(true);
  });

  it("owing: enrolled mid-term on 2027-03-01 -> fee owed 2027-03-01; not owed when today < term start", () => {
    const mid = fixture({ ...base, enrolments: [enrol({ pricing: "per_term", rate_cents: null, term_fee_cents: 65000, starts_on: "2027-03-01" })] });
    const led = familyLedger(mid, "f1");
    expect(led.entries.filter((e) => e.kind === "term_fee")).toEqual([
      expect.objectContaining({ date: "2027-03-01", amountCents: 65000 }),
    ]);
    expect(led.owingCents).toBe(65000);
    const early = familyLedger({ ...mid, today: "2027-01-15" }, "f1");
    expect(early.entries).toHaveLength(0);
    expect(early.owingCents).toBe(0);
  });

  it("override: term fee override 40000 used instead of 65000", () => {
    const input = fixture({ ...base, termFees: [{ enrolment_id: "e1", term_id: "term1", fee_cents: 40000, created_at: NOW }] });
    expect(familyLedger(input, "f1").owingCents).toBe(40000);
    const { lessons, lessonStudents } = tenLessons();
    const vals = lessonStudentValues({ ...input, lessons, lessonStudents });
    expect(vals.every((v) => v.valueCents === 4000)).toBe(true);
  });

  it("no term fee at all is 0, never NaN", () => {
    const input = fixture({ ...base, enrolments: [enrol({ pricing: "per_term", rate_cents: null, term_fee_cents: null })] });
    const led = familyLedger(input, "f1");
    expect(Number.isNaN(led.owingCents)).toBe(false);
    expect(led.owingCents).toBe(0);
  });

  it("term fee with no lessons: no values, no NaN, fee still owed", () => {
    const input = fixture(base);
    expect(lessonStudentValues(input)).toEqual([]);
    const led = familyLedger(input, "f1");
    expect(led.owingCents).toBe(65000);
    expect(Number.isNaN(led.chargedCents)).toBe(false);
  });

  it("lessons outside any term get value 0", () => {
    const input = fixture({
      ...base,
      lessons: [lesson("lx", "2027-06-01T00:30:00Z")],
      lessonStudents: [ls("lx", true)],
    });
    const vals = lessonStudentValues(input);
    expect(vals).toHaveLength(1);
    expect(vals[0].valueCents).toBe(0);
  });

  it("per-term families get no per-lesson ledger entries; charged is the term fee only", () => {
    const { lessons, lessonStudents } = tenLessons();
    const led = familyLedger(fixture({ ...base, lessons, lessonStudents }), "f1");
    expect(led.entries.filter((e) => e.kind === "lesson")).toHaveLength(0);
    expect(led.chargedCents).toBe(65000);
  });
});

describe("hour pack", () => {
  const hp = enrol({ pricing: "hour_pack", rate_cents: null });
  const mk = (n: number, mins: number) => {
    const lessons: MoneyInput["lessons"] = [];
    const lessonStudents: MoneyInput["lessonStudents"] = [];
    for (let i = 0; i < n; i++) {
      lessons.push(lesson(`h${i + 1}`, `2027-03-0${i + 2}T00:30:00Z`, { duration_minutes: mins }));
      lessonStudents.push(ls(`h${i + 1}`, true));
    }
    return { lessons, lessonStudents };
  };

  it("10h for $600, three 1.5h lessons -> 4.5h used, 5.5 left, each lesson 9000", () => {
    const input = fixture({ enrolments: [hp], hourPacks: [pack("pa", "2027-01-05", 10, 60000)], ...mk(3, 90) });
    const vals = lessonStudentValues(input);
    expect(vals.map((v) => v.valueCents)).toEqual([9000, 9000, 9000]);
    expect(vals.reduce((a, v) => a + v.hoursUsed, 0)).toBe(4.5);
    expect(hoursLeft(input).get("s1")).toBe(5.5);
    const led = familyLedger(input, "f1");
    expect(led.entries.filter((e) => e.kind === "hour_pack")).toEqual([
      expect.objectContaining({ date: "2027-01-05", amountCents: 60000 }),
    ]);
    expect(led.owingCents).toBe(60000);
  });

  it("FIFO: pack A 2h@$100/h then pack B 10h@$60/h; a 3h lesson -> 20000 + 6000 = 26000", () => {
    const input = fixture({
      enrolments: [hp],
      hourPacks: [pack("pb", "2027-02-01", 10, 60000), pack("pa", "2027-01-01", 2, 20000)],
      ...mk(1, 180),
    });
    expect(lessonStudentValues(input)[0].valueCents).toBe(26000);
    expect(hoursLeft(input).get("s1")).toBe(9);
  });

  it("overdrawn: 1h left, 2h lesson -> -1 left; extra hour at newest pack rate; next pack absorbs it", () => {
    const one = fixture({ enrolments: [hp], hourPacks: [pack("pa", "2027-01-01", 1, 10000)], ...mk(1, 120) });
    expect(hoursLeft(one).get("s1")).toBe(-1);
    expect(lessonStudentValues(one)[0].valueCents).toBe(20000);
    const two = { ...one, hourPacks: [pack("pa", "2027-01-01", 1, 10000), pack("pb", "2027-03-10", 5, 40000)] };
    expect(hoursLeft(two).get("s1")).toBe(4);
    expect(lessonStudentValues(two)[0].valueCents).toBe(10000 + 8000);
  });

  it("hoursLeft has no float residue: 2.5h minus three 50-min lessons is exactly 0; 1h minus three 20-min is exactly 0", () => {
    const a = fixture({ enrolments: [hp], hourPacks: [pack("pa", "2027-01-01", 2.5, 25000)], ...mk(3, 50) });
    expect(hoursLeft(a).get("s1")).toBe(0);
    const b = fixture({ enrolments: [hp], hourPacks: [pack("pa", "2027-01-01", 1, 10000)], ...mk(3, 20) });
    expect(hoursLeft(b).get("s1")).toBe(0);
  });

  it("carry-over pack adds no ledger charge but still values lessons and counts hours", () => {
    const input = fixture({
      enrolments: [hp],
      hourPacks: [{ ...pack("pa", "2027-01-05", 10, 60000), is_carry_over: true }],
      adjustments: [adj("a1", "2027-01-01", "opening_balance", 5000)],
      ...mk(1, 60),
    });
    const led = familyLedger(input, "f1");
    expect(led.entries.some((e) => e.kind === "hour_pack")).toBe(false);
    expect(led.owingCents).toBe(5000);
    expect(lessonStudentValues(input)[0].valueCents).toBe(6000);
    expect(hoursLeft(input).get("s1")).toBe(9);
  });

  it("pack-less student: value 0, hours -1.5, no NaN", () => {
    const input = fixture({ enrolments: [hp], ...mk(1, 90) });
    const vals = lessonStudentValues(input);
    expect(vals[0].valueCents).toBe(0);
    expect(hoursLeft(input).get("s1")).toBe(-1.5);
    const led = familyLedger(input, "f1");
    expect(Number.isNaN(led.owingCents)).toBe(false);
    expect(led.owingCents).toBe(0);
  });
});

describe("unrecorded lesson", () => {
  it("charge null -> no value, no owing", () => {
    const input = fixture({
      enrolments: [enrol()],
      lessons: [lesson("l1", "2027-03-02T00:30:00Z")],
      lessonStudents: [ls("l1", null)],
    });
    expect(lessonStudentValues(input)).toEqual([]);
    expect(familyLedger(input, "f1").owingCents).toBe(0);
  });

  it("a cancelled lesson with charge true is still charged", () => {
    const input = fixture({
      enrolments: [enrol()],
      lessons: [lesson("l1", "2027-03-02T00:30:00Z", { status: "cancelled" })],
      lessonStudents: [ls("l1", true)],
    });
    expect(familyLedger(input, "f1").owingCents).toBe(7000);
  });

  it("a one-off (no enrolment) is worth 0", () => {
    const input = fixture({
      lessons: [lesson("l1", "2027-03-02T00:30:00Z", { class_id: null })],
      lessonStudents: [ls("l1", true)],
    });
    const vals = lessonStudentValues(input);
    expect(vals[0]).toMatchObject({ valueCents: 0, enrolmentId: null, pricing: null });
  });
});

describe("tutor pay", () => {
  const rates = [
    { id: "r1", tutor_id: "t1", hourly_cents: 4000, effective_from: "2027-01-01", created_at: NOW },
    { id: "r2", tutor_id: "t1", hourly_cents: 5000, effective_from: "2027-03-01", created_at: NOW },
  ];
  const input = fixture({
    enrolments: [enrol()],
    rates,
    staff: [{ id: "t1", on_costs_pct: 12 }],
    lessons: [
      lesson("l1", "2027-02-23T00:30:00Z", { duration_minutes: 90 }),
      lesson("l2", "2027-03-02T00:30:00Z", { duration_minutes: 90 }),
      lesson("l3", "2027-03-09T00:30:00Z", { pay_tutor: false }),
    ],
    lessonStudents: [ls("l1", true), ls("l2", true), ls("l3", true)],
  });

  it("uses the old rate before 2027-03-01 and the new rate after; on-costs not included", () => {
    const pay = tutorPay(input, "t1", "2027-01-01", "2027-12-31");
    expect(pay.lessons.map((l) => [l.lessonId, l.hours, l.payCents])).toEqual([
      ["l1", 1.5, 6000],
      ["l2", 1.5, 7500],
    ]);
    expect(pay.hours).toBe(3);
    expect(pay.payCents).toBe(13500);
  });

  it("on-costs 12% show in worth", () => {
    const rows = worth(input, "tutor", "2027-01-01", "2027-12-31");
    expect(rows).toEqual([
      { key: "t1", valueCents: 21000, tutorCostCents: Math.round(6000 * 1.12) + Math.round(7500 * 1.12), worthCents: 21000 - 6720 - 8400 },
    ]);
  });

  it("on-costs round exactly: pay 1290 at 15% -> 1484 (1483.5), not 1483", () => {
    const i = fixture({
      rates: [{ id: "r1", tutor_id: "t1", hourly_cents: 1290, effective_from: "2027-01-01", created_at: NOW }],
      staff: [{ id: "t1", on_costs_pct: 15 }],
      lessons: [lesson("l1", "2027-03-02T00:30:00Z")],
      lessonStudents: [ls("l1", true)],
    });
    expect(worth(i, "tutor", "2027-03-01", "2027-03-31")[0].tutorCostCents).toBe(1484);
  });

  it("range is inclusive in Adelaide dates", () => {
    const pay = tutorPay(input, "t1", "2027-03-02", "2027-03-02");
    expect(pay.lessons.map((l) => l.lessonId)).toEqual(["l2"]);
  });
});

describe("worth", () => {
  it("by month in Adelaide: lesson at 2027-02-28T14:00Z counts in 2027-03", () => {
    const input = fixture({
      enrolments: [enrol()],
      lessons: [lesson("l1", "2027-02-28T14:00:00Z", { pay_tutor: false })],
      lessonStudents: [ls("l1", true)],
    });
    const rows = worth(input, "month", "2027-03-01", "2027-03-31");
    expect(rows).toEqual([{ key: "2027-03", valueCents: 7000, tutorCostCents: 0, worthCents: 7000 }]);
    expect(worth(input, "month", "2027-02-01", "2027-02-28")).toEqual([]);
  });

  it("gst: registered -> gstPart(11000)=1000 and worth excludes it; not registered -> 0", () => {
    expect(gstPart(11000, true)).toBe(1000);
    expect(gstPart(11000, false)).toBe(0);
    const base = fixture({
      enrolments: [enrol({ rate_cents: 11000 })],
      lessons: [lesson("l1", "2027-03-02T00:30:00Z", { pay_tutor: false })],
      lessonStudents: [ls("l1", true)],
    });
    expect(worth(base, "class", "2027-03-01", "2027-03-31")[0].valueCents).toBe(11000);
    expect(worth({ ...base, gstRegistered: true }, "class", "2027-03-01", "2027-03-31")[0].valueCents).toBe(10000);
  });

  it("class grouping puts one-offs under 'one-off'", () => {
    const input = fixture({
      lessons: [lesson("l1", "2027-03-02T00:30:00Z", { class_id: null })],
      lessonStudents: [ls("l1", true)],
    });
    expect(worth(input, "class", "2027-03-01", "2027-03-31").map((r) => r.key)).toEqual(["one-off"]);
  });

  it("student grouping splits tutor cost across charged students, remainder to first by id; no charged -> 'unassigned'", () => {
    const input = fixture({
      students: [{ id: "s1", family_id: "f1" }, { id: "s2", family_id: "f1" }],
      enrolments: [enrol(), enrol({ id: "e2", student_id: "s2" })],
      rates: [{ id: "r1", tutor_id: "t1", hourly_cents: 4001, effective_from: "2027-01-01", created_at: NOW }],
      lessons: [lesson("l1", "2027-03-02T00:30:00Z"), lesson("l2", "2027-03-03T00:30:00Z")],
      lessonStudents: [ls("l1", true, "s2"), ls("l1", true, "s1"), ls("l2", null, "s1")],
    });
    // l1: cost 4001 split s1/s2 -> 2001 / 2000; l2 paid but no charged students -> unassigned 4001
    const rows = worth(input, "student", "2027-03-01", "2027-03-31");
    expect(rows).toEqual([
      { key: "s1", valueCents: 7000, tutorCostCents: 2001, worthCents: 4999 },
      { key: "s2", valueCents: 7000, tutorCostCents: 2000, worthCents: 5000 },
      { key: "unassigned", valueCents: 0, tutorCostCents: 4001, worthCents: -4001 },
    ]);
  });
});

describe("adjustments", () => {
  it("opening balance 5000 + credit -2000 -> owing 3000", () => {
    const input = fixture({ adjustments: [adj("a1", "2027-01-01", "opening_balance", 5000), adj("a2", "2027-01-05", "credit", -2000)] });
    const led = familyLedger(input, "f1");
    expect(led.chargedCents).toBe(3000);
    expect(led.owingCents).toBe(3000);
    expect(led.entries.map((e) => e.amountCents)).toEqual([5000, -2000]);
  });

  it("ignores other families", () => {
    const input = fixture({ adjustments: [{ ...adj("a1", "2027-01-01", "charge", 5000), family_id: "f2" }] });
    expect(familyLedger(input, "f1").owingCents).toBe(0);
  });
});

describe("cashByMonth", () => {
  it("buckets payments and expenses by month", () => {
    const expense = (id: string, on: string, amt: number) => ({
      id, spent_on: on, amount_cents: amt, gst_cents: 0, category_id: "c", supplier: null, note: null, receipt_path: null, created_at: NOW,
    });
    const rows = cashByMonth(
      [payment("p1", "2027-03-02", 10000), payment("p2", "2027-03-20", 5000), payment("p3", "2027-04-01", 7000), payment("p4", "2027-06-01", 1)],
      [expense("x1", "2027-03-10", 3000), expense("x2", "2027-04-15", 9000)],
      "2027-03-01",
      "2027-05-31",
    );
    expect(rows).toEqual([
      { month: "2027-03", inCents: 15000, outCents: 3000, netCents: 12000 },
      { month: "2027-04", inCents: 7000, outCents: 9000, netCents: -2000 },
    ]);
  });
});

describe("ledger labels (M5)", () => {
  it("labels opening balances, adjustment kinds and payment methods in plain words", () => {
    const input = fixture({
      adjustments: [
        { id: "a1", family_id: "f1", on_date: "2027-01-01", kind: "opening_balance", amount_cents: 500, note: null, created_at: NOW },
        { id: "a2", family_id: "f1", on_date: "2027-01-02", kind: "opening_balance", amount_cents: 100, note: "From old system", created_at: NOW },
        { id: "a3", family_id: "f1", on_date: "2027-01-03", kind: "credit", amount_cents: -100, note: null, created_at: NOW },
      ],
      payments: [{ ...payment("p1", "2027-01-04", 1000), method: "bank_transfer" }, { ...payment("p2", "2027-01-05", 1000), method: "weird" }],
    });
    const byRef = new Map(familyLedger(input, "f1").entries.map((e) => [e.refId, e]));
    expect(byRef.get("a1")).toMatchObject({ label: "Opening balance", adjustmentKind: "opening_balance" });
    expect(byRef.get("a2")?.label).toBe("Opening balance: From old system");
    expect(byRef.get("a3")).toMatchObject({ label: "Credit", adjustmentKind: "credit" });
    expect(byRef.get("p1")?.label).toBe("Payment (Bank transfer)");
    expect(byRef.get("p2")?.label).toBe("Payment (weird)");
  });
});
