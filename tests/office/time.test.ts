import { describe, expect, it } from "vitest";
import { adelaideDate, localDateTimeToIso, pickDateRange } from "../../lib/office/time";

describe("adelaideDate", () => {
  it("rolls into the next day during daylight saving (UTC+10:30)", () => {
    expect(adelaideDate("2027-02-28T14:00:00Z")).toBe("2027-03-01");
  });
  it("uses UTC+9:30 in winter", () => {
    expect(adelaideDate("2027-07-01T14:30:00Z")).toBe("2027-07-02");
    expect(adelaideDate("2027-07-01T14:00:00Z")).toBe("2027-07-01");
  });
});

describe("localDateTimeToIso", () => {
  it("uses ACST (+9:30) after daylight saving ends", () => {
    expect(localDateTimeToIso("2027-04-04T16:00")).toBe("2027-04-04T06:30:00.000Z");
  });
  it("uses ACDT (+10:30) in summer", () => {
    expect(localDateTimeToIso("2027-02-04T16:00")).toBe("2027-02-04T05:30:00.000Z");
  });
  it("throws on malformed input", () => {
    for (const bad of ["", "2027-04-04", "2027-04-04 16:00", "2027-02-30T10:00", "2027-04-04T25:00", "2027-04-04T16:60"]) {
      expect(() => localDateTimeToIso(bad)).toThrow();
    }
  });
  it("throws on a local time skipped by the spring-forward gap", () => {
    expect(() => localDateTimeToIso("2027-10-03T02:30")).toThrow();
  });
});

describe("pickDateRange", () => {
  const d = { from: "2027-01-01", to: "2027-01-31" };
  it("uses valid dates as given", () => {
    expect(pickDateRange("2027-02-01", "2027-02-10", d)).toEqual({ from: "2027-02-01", to: "2027-02-10", reversed: false });
  });
  it("falls back per field for missing or invalid input", () => {
    expect(pickDateRange(undefined, "nope", d)).toEqual({ ...d, reversed: false });
  });
  it("uses the defaults and flags it when from is after to", () => {
    expect(pickDateRange("2027-03-01", "2027-02-01", d)).toEqual({ ...d, reversed: true });
  });
});
