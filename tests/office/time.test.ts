import { describe, expect, it } from "vitest";
import { adelaideDate } from "../../lib/office/time";

describe("adelaideDate", () => {
  it("rolls into the next day during daylight saving (UTC+10:30)", () => {
    expect(adelaideDate("2027-02-28T14:00:00Z")).toBe("2027-03-01");
  });
  it("uses UTC+9:30 in winter", () => {
    expect(adelaideDate("2027-07-01T14:30:00Z")).toBe("2027-07-02");
    expect(adelaideDate("2027-07-01T14:00:00Z")).toBe("2027-07-01");
  });
});
