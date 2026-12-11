import { describe, expect, it } from "vitest";
import { endOpenPlan, overlappingEnrolment, termDeleteBlock } from "../../lib/office/enrolment";

const e = (id: string, starts_on: string, ends_on: string | null) => ({ id, starts_on, ends_on });

describe("overlappingEnrolment (I3)", () => {
  it("finds an open or later-ending enrolment that a new open-ended one would overlap", () => {
    expect(overlappingEnrolment([e("a", "2027-01-01", null)], "2027-03-01")?.id).toBe("a");
    expect(overlappingEnrolment([e("a", "2027-01-01", "2027-03-01")], "2027-03-01")?.id).toBe("a"); // same day counts
    expect(overlappingEnrolment([e("a", "2027-05-01", null)], "2027-03-01")?.id).toBe("a"); // starts later, still overlaps
  });
  it("allows a new enrolment after an ended one", () => {
    expect(overlappingEnrolment([e("a", "2027-01-01", "2027-02-28")], "2027-03-01")).toBeNull();
    expect(overlappingEnrolment([], "2027-03-01")).toBeNull();
  });
  it("checks a changed end date against the student's other enrolments in the class", () => {
    const rows = [e("a", "2027-01-01", "2027-02-28"), e("b", "2027-03-01", null)];
    expect(overlappingEnrolment(rows, "2027-01-01", "2027-03-05", "a")?.id).toBe("b");
    expect(overlappingEnrolment(rows, "2027-01-01", "2027-02-27", "a")).toBeNull();
  });
});

describe("endOpenPlan (I4)", () => {
  const today = "2027-03-10";
  it("ends open and later-ending enrolments today; leaves ended ones alone", () => {
    const plan = endOpenPlan([e("open", "2027-01-01", null), e("later", "2027-01-01", "2027-06-30"), e("done", "2027-01-01", "2027-03-01"), e("today", "2027-01-01", today)], today);
    expect(plan.end.sort()).toEqual(["later", "open"]);
    expect(plan.remove).toEqual([]);
  });
  it("removes enrolments that have not started yet (an end date before the start is not valid)", () => {
    const plan = endOpenPlan([e("future", "2027-04-01", null), e("startsToday", today, null)], today);
    expect(plan.remove).toEqual(["future"]);
    expect(plan.end).toEqual(["startsToday"]);
  });
});

describe("termDeleteBlock (I5)", () => {
  const today = "2027-03-10";
  it("refuses a term that has started", () => {
    expect(termDeleteBlock({ starts_on: "2027-03-10" }, today, false)).toMatch(/started/);
    expect(termDeleteBlock({ starts_on: "2027-01-01" }, today, false)).toMatch(/started/);
  });
  it("refuses a term with fee overrides", () => {
    expect(termDeleteBlock({ starts_on: "2027-04-20" }, today, true)).toMatch(/override/);
  });
  it("allows a future term with no overrides, or one with no start date", () => {
    expect(termDeleteBlock({ starts_on: "2027-04-20" }, today, false)).toBeNull();
    expect(termDeleteBlock({ starts_on: null }, today, false)).toBeNull();
  });
});
