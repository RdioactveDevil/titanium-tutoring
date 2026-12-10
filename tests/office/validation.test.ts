import { describe, expect, it } from "vitest";
import { centsFromDollars, dateYmd, rateInput, settingsInput, termInput, tutorInput } from "../../lib/office/validation";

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
