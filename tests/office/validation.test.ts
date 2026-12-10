import { describe, expect, it } from "vitest";
import { expenseInput, adjustmentInput, packInput, paymentInput, classInput, enrolInput, centsFromDollars, dateYmd, familyInput, rateInput, studentInput, settingsInput, termInput, tutorInput } from "../../lib/office/validation";

describe("centsFromDollars", () => {
  it("parses dollars to integer cents", () => {
    expect(centsFromDollars().parse("$1,200.00")).toBe(120000);
    expect(centsFromDollars().parse("70.5")).toBe(7050);
    expect(centsFromDollars().parse("70")).toBe(7000);
    expect(centsFromDollars().parse("0.07")).toBe(7);
    expect(centsFromDollars().parse("19.99")).toBe(1999);
  });
  it("rejects negatives unless allowed", () => {
    expect(centsFromDollars().safeParse("-5").success).toBe(false);
    expect(centsFromDollars({ allowNegative: true }).parse("-5")).toBe(-500);
    expect(centsFromDollars({ allowNegative: true }).parse("-$1,000.25")).toBe(-100025);
  });
  it("rejects junk and more than 2 decimals", () => {
    for (const bad of ["", "abc", "1.234", "1.2.3", "$"]) {
      expect(centsFromDollars().safeParse(bad).success).toBe(false);
    }
  });
});

describe("dateYmd", () => {
  it("accepts real dates only", () => {
    expect(dateYmd.safeParse("2027-01-27").success).toBe(true);
    expect(dateYmd.safeParse("2027-02-30").success).toBe(false);
    expect(dateYmd.safeParse("27/01/2027").success).toBe(false);
  });
});

describe("termInput", () => {
  it("rejects ends_on before starts_on", () => {
    expect(termInput.safeParse({ name: "Term 1 2027", starts_on: "2027-04-11", ends_on: "2027-01-27" }).success).toBe(false);
  });
  it("accepts a valid term", () => {
    expect(termInput.safeParse({ name: "Term 1 2027", starts_on: "2027-01-27", ends_on: "2027-04-11" }).success).toBe(true);
  });
});

describe("settingsInput", () => {
  const ok = { notice_hours: 24, low_hours_threshold: 2, stale_enquiry_days: 7, gst_registered: false };
  it("accepts valid", () => expect(settingsInput.safeParse(ok).success).toBe(true));
  it("rejects notice_hours 200", () => expect(settingsInput.safeParse({ ...ok, notice_hours: 200 }).success).toBe(false));
  it("rejects stale_enquiry_days 0 and 91", () => {
    expect(settingsInput.safeParse({ ...ok, stale_enquiry_days: 0 }).success).toBe(false);
    expect(settingsInput.safeParse({ ...ok, stale_enquiry_days: 91 }).success).toBe(false);
  });
});

describe("tutorInput / rateInput", () => {
  it("validates colour and on-costs", () => {
    const base = { full_name: "A B", email: "a@b.co", phone: "", colour: "#aabbcc", on_costs_pct: 12 };
    expect(tutorInput.safeParse(base).success).toBe(true);
    expect(tutorInput.safeParse({ ...base, colour: "red" }).success).toBe(false);
    expect(tutorInput.safeParse({ ...base, on_costs_pct: 101 }).success).toBe(false);
  });
  it("converts rate dollars to cents", () => {
    expect(rateInput.parse({ hourly: "45.00", effective_from: "2026-12-10" })).toEqual({ hourly_cents: 4500, effective_from: "2026-12-10" });
  });
});

describe("fix round 1: blanks, caps, zero", () => {
  const settingsOk = { notice_hours: 24, low_hours_threshold: 2, stale_enquiry_days: 7, gst_registered: false };
  const tutorOk = { full_name: "A B", email: "a@b.co", phone: "", colour: "#aabbcc", on_costs_pct: 12 };
  it("rejects blank numeric fields", () => {
    for (const blank of ["", "  "]) {
      expect(tutorInput.safeParse({ ...tutorOk, on_costs_pct: blank }).success).toBe(false);
      expect(settingsInput.safeParse({ ...settingsOk, notice_hours: blank }).success).toBe(false);
      expect(settingsInput.safeParse({ ...settingsOk, low_hours_threshold: blank }).success).toBe(false);
      expect(settingsInput.safeParse({ ...settingsOk, stale_enquiry_days: blank }).success).toBe(false);
    }
  });
  it("still accepts numeric strings", () => {
    expect(settingsInput.parse({ ...settingsOk, notice_hours: "24", low_hours_threshold: "1.5" }).low_hours_threshold).toBe(1.5);
    expect(tutorInput.parse({ ...tutorOk, on_costs_pct: "0" }).on_costs_pct).toBe(0);
  });
  it("caps cents at int4 max", () => {
    expect(centsFromDollars().parse("21,474,836.47")).toBe(2147483647);
    expect(centsFromDollars().safeParse("21,474,836.48").success).toBe(false);
    expect(centsFromDollars().safeParse("30,000,000").success).toBe(false);
    expect(centsFromDollars({ allowNegative: true }).safeParse("-30,000,000").success).toBe(false);
  });
  it("rejects a $0 hourly rate", () => {
    expect(rateInput.safeParse({ hourly: "0", effective_from: "2026-12-10" }).success).toBe(false);
    expect(rateInput.safeParse({ hourly: "0.00", effective_from: "2026-12-10" }).success).toBe(false);
    expect(rateInput.safeParse({ hourly: "0.01", effective_from: "2026-12-10" }).success).toBe(true);
  });
  it("caps low_hours_threshold at 999.99", () => {
    expect(settingsInput.safeParse({ ...settingsOk, low_hours_threshold: 999.99 }).success).toBe(true);
    expect(settingsInput.safeParse({ ...settingsOk, low_hours_threshold: 1000 }).success).toBe(false);
  });
  it("parses -0 as +0", () => {
    expect(Object.is(centsFromDollars().parse("-0"), 0)).toBe(true);
    expect(Object.is(centsFromDollars({ allowNegative: true }).parse("-0.00"), 0)).toBe(true);
  });
});

describe("familyInput / studentInput", () => {
  it("requires parent_name", () => {
    expect(familyInput.safeParse({ parent_name: "" }).success).toBe(false);
    expect(familyInput.safeParse({ parent_name: "   " }).success).toBe(false);
    expect(familyInput.safeParse({}).success).toBe(false);
  });
  it("trims and nulls empty optional fields", () => {
    const f = familyInput.parse({ parent_name: " Mai Nguyen ", email: "", phone: "  ", other_contacts: "", notes: " hi " });
    expect(f).toEqual({ parent_name: "Mai Nguyen", email: null, phone: null, other_contacts: null, notes: "hi" });
  });
  it("validates email when present", () => {
    expect(familyInput.safeParse({ parent_name: "A", email: "nope" }).success).toBe(false);
    expect(familyInput.parse({ parent_name: "A", email: " A@B.invalid " }).email).toBe("a@b.invalid");
  });
  it("requires first_name and nulls empty optionals", () => {
    expect(studentInput.safeParse({ first_name: " " }).success).toBe(false);
    expect(studentInput.parse({ first_name: " Lee ", last_name: "", year_level: "Year 9", school: "", subjects: " " })).toEqual({
      first_name: "Lee", last_name: null, year_level: "Year 9", school: null, subjects: null,
    });
  });
});

const TUTOR = "11111111-1111-4111-8111-111111111111";
const baseClass = { name: "Maths Y10", subject: "", kind: "group", mode: "online", location: "", gradefarm_link: "", tutor_id: TUTOR, weekday: "", start_time: "", duration_minutes: "60", starts_on: "2027-02-01", ends_on: "" };

describe("classInput", () => {
  it("accepts a weekly class (0 = Sunday) with both weekday and time", () => {
    const r = classInput.parse({ ...baseClass, weekday: "0", start_time: "16:00" });
    expect(r.weekday).toBe(0);
    expect(r.start_time).toBe("16:00");
    expect(r.duration_minutes).toBe(60);
    expect(r.ends_on).toBeNull();
  });
  it("accepts an ad-hoc class with neither", () => {
    const r = classInput.parse(baseClass);
    expect(r.weekday).toBeNull();
    expect(r.start_time).toBeNull();
  });
  it("rejects only one of weekday/time", () => {
    expect(classInput.safeParse({ ...baseClass, weekday: "2" }).success).toBe(false);
    expect(classInput.safeParse({ ...baseClass, start_time: "16:00" }).success).toBe(false);
  });
  it("rejects bad weekday, time and duration", () => {
    expect(classInput.safeParse({ ...baseClass, weekday: "7", start_time: "16:00" }).success).toBe(false);
    expect(classInput.safeParse({ ...baseClass, weekday: "1", start_time: "25:00" }).success).toBe(false);
    expect(classInput.safeParse({ ...baseClass, duration_minutes: "14" }).success).toBe(false);
    expect(classInput.safeParse({ ...baseClass, duration_minutes: "301" }).success).toBe(false);
    expect(classInput.safeParse({ ...baseClass, duration_minutes: "" }).success).toBe(false);
    expect(classInput.safeParse({ ...baseClass, tutor_id: "nope" }).success).toBe(false);
  });
  it("rejects an end date before the start", () => {
    expect(classInput.safeParse({ ...baseClass, ends_on: "2027-01-31" }).success).toBe(false);
  });
});

const baseEnrol = { student_id: TUTOR, class_id: TUTOR, starts_on: "2027-02-01", pricing: "per_lesson", dollars: "70" };

describe("enrolInput", () => {
  it("per_lesson requires a positive rate", () => {
    expect(enrolInput.parse(baseEnrol)).toMatchObject({ pricing: "per_lesson", rate_cents: 7000, term_fee_cents: null });
    expect(enrolInput.safeParse({ ...baseEnrol, dollars: "" }).success).toBe(false);
    expect(enrolInput.safeParse({ ...baseEnrol, dollars: "0" }).success).toBe(false);
  });
  it("per_term requires a fee but allows $0", () => {
    expect(enrolInput.parse({ ...baseEnrol, pricing: "per_term", dollars: "650" })).toMatchObject({ rate_cents: null, term_fee_cents: 65000 });
    expect(enrolInput.parse({ ...baseEnrol, pricing: "per_term", dollars: "0" }).term_fee_cents).toBe(0);
    expect(enrolInput.safeParse({ ...baseEnrol, pricing: "per_term", dollars: "" }).success).toBe(false);
  });
  it("hour_pack needs neither and ignores any amount", () => {
    expect(enrolInput.parse({ ...baseEnrol, pricing: "hour_pack", dollars: "" })).toMatchObject({ rate_cents: null, term_fee_cents: null });
    expect(enrolInput.parse({ ...baseEnrol, pricing: "hour_pack", dollars: "99" })).toMatchObject({ rate_cents: null, term_fee_cents: null });
  });
  it("rejects unknown pricing and bad dates", () => {
    expect(enrolInput.safeParse({ ...baseEnrol, pricing: "free" }).success).toBe(false);
    expect(enrolInput.safeParse({ ...baseEnrol, starts_on: "x" }).success).toBe(false);
  });
});

describe("paymentInput", () => {
  const base = { received_on: "2027-02-01", dollars: "100", method: "bank_transfer", reference: "", note: "" };
  it("parses a payment", () => {
    expect(paymentInput.parse(base)).toMatchObject({ received_on: "2027-02-01", amount_cents: 10000, method: "bank_transfer", reference: null, note: null });
  });
  it("rejects 0, blank and negative amounts, bad method, missing date", () => {
    expect(paymentInput.safeParse({ ...base, dollars: "0" }).success).toBe(false);
    expect(paymentInput.safeParse({ ...base, dollars: "" }).success).toBe(false);
    expect(paymentInput.safeParse({ ...base, dollars: "-5" }).success).toBe(false);
    expect(paymentInput.safeParse({ ...base, method: "crypto" }).success).toBe(false);
    expect(paymentInput.safeParse({ ...base, received_on: "" }).success).toBe(false);
  });
});

describe("packInput", () => {
  const base = { sold_on: "2027-02-01", hours: "10", dollars: "600", note: "" };
  it("parses a pack", () => {
    expect(packInput.parse(base)).toMatchObject({ sold_on: "2027-02-01", hours: 10, price_cents: 60000, note: null });
    expect(packInput.parse({ ...base, hours: "2.25", dollars: "0" })).toMatchObject({ hours: 2.25, price_cents: 0 });
  });
  it("rejects 0 hours, blank hours, >2dp, too many hours, bad price", () => {
    expect(packInput.safeParse({ ...base, hours: "0" }).success).toBe(false);
    expect(packInput.safeParse({ ...base, hours: "" }).success).toBe(false);
    expect(packInput.safeParse({ ...base, hours: "1.005" }).success).toBe(false);
    expect(packInput.safeParse({ ...base, hours: "10000" }).success).toBe(false);
    expect(packInput.safeParse({ ...base, dollars: "-1" }).success).toBe(false);
    expect(packInput.safeParse({ ...base, dollars: "" }).success).toBe(false);
  });
});

describe("adjustmentInput", () => {
  const base = { on_date: "2027-02-01", kind: "credit", dollars: "25", note: "Make-up" };
  it("stores a credit as negative and a charge as positive", () => {
    expect(adjustmentInput.parse(base).amount_cents).toBe(-2500);
    expect(adjustmentInput.parse({ ...base, kind: "charge" }).amount_cents).toBe(2500);
  });
  it("rejects 0, opening_balance, and a missing note", () => {
    expect(adjustmentInput.safeParse({ ...base, dollars: "0" }).success).toBe(false);
    expect(adjustmentInput.safeParse({ ...base, kind: "opening_balance" }).success).toBe(false);
    expect(adjustmentInput.safeParse({ ...base, note: "  " }).success).toBe(false);
  });
});

describe("expenseInput", () => {
  const CAT = "00000000-0000-4000-8000-000000000001";
  const base = { spent_on: "2027-03-02", amount: "110.00", gst: "10.00", category_id: CAT, supplier: " Officeworks ", note: "" };
  it("parses to cents and trims", () => {
    expect(expenseInput.parse(base)).toEqual({ spent_on: "2027-03-02", amount_cents: 11000, gst_cents: 1000, category_id: CAT, supplier: "Officeworks", note: null });
  });
  it("treats blank GST as 0 and missing optionals as null", () => {
    const r = expenseInput.parse({ spent_on: "2027-03-02", amount: "5", gst: "  ", category_id: CAT });
    expect(r.gst_cents).toBe(0);
    expect(r.supplier).toBeNull();
    expect(r.note).toBeNull();
  });
  it("rejects zero amount, GST over amount, bad category and bad date", () => {
    expect(expenseInput.safeParse({ ...base, amount: "0" }).success).toBe(false);
    const g = expenseInput.safeParse({ ...base, gst: "110.01" });
    expect(g.success ? "" : g.error.issues[0].message).toBe("GST can't be more than the amount");
    expect(expenseInput.safeParse({ ...base, gst: "110" }).success).toBe(true);
    expect(expenseInput.safeParse({ ...base, category_id: "nope" }).success).toBe(false);
    expect(expenseInput.safeParse({ ...base, spent_on: "2027-02-30" }).success).toBe(false);
  });
  it("gives friendly max-length messages", () => {
    const s = expenseInput.safeParse({ ...base, supplier: "x".repeat(121) });
    expect(s.success ? "" : s.error.issues[0].message).toBe("Supplier must be at most 120 characters");
    const n = expenseInput.safeParse({ ...base, note: "x".repeat(501) });
    expect(n.success ? "" : n.error.issues[0].message).toBe("Note must be at most 500 characters");
  });
});
