import { describe, expect, it } from "vitest";
import { centsFromDollars, dateYmd, familyInput, rateInput, studentInput, settingsInput, termInput, tutorInput } from "../../lib/office/validation";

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
