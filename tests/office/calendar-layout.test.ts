import { describe, expect, it } from "vitest";
import { layoutDay } from "../../lib/office/calendar-layout";
import { weekRange } from "../../lib/office/time";

describe("layoutDay", () => {
  it("places a 4pm 60-minute Adelaide lesson at slot 18 with height 2", () => {
    // 2027-04-04 16:00 ACST = 06:30Z
    const [l] = layoutDay([{ id: "a", startsAt: "2027-04-04T06:30:00Z", durationMinutes: 60 }]);
    expect(l).toMatchObject({ id: "a", top: 18, height: 2, column: 0, columns: 1 });
  });
  it("splits overlapping lessons into two columns", () => {
    const out = layoutDay([
      { id: "a", startsAt: "2027-04-04T06:30:00Z", durationMinutes: 60 },
      { id: "b", startsAt: "2027-04-04T07:00:00Z", durationMinutes: 60 },
    ]);
    expect(out.find((l) => l.id === "a")).toMatchObject({ column: 0, columns: 2 });
    expect(out.find((l) => l.id === "b")).toMatchObject({ column: 1, columns: 2 });
  });
  it("keeps back-to-back lessons in one column", () => {
    const out = layoutDay([
      { id: "a", startsAt: "2027-04-04T06:30:00Z", durationMinutes: 60 },
      { id: "b", startsAt: "2027-04-04T07:30:00Z", durationMinutes: 60 },
    ]);
    expect(out.map((l) => l.columns)).toEqual([1, 1]);
  });
  it("clamps lessons outside the visible hours into view", () => {
    // 06:00 ACST = 2027-04-03T20:30Z, 22:00 ACST = 12:30Z
    const [early, late] = layoutDay([
      { id: "e", startsAt: "2027-04-03T20:30:00Z", durationMinutes: 60 },
      { id: "l", startsAt: "2027-04-04T12:30:00Z", durationMinutes: 60 },
    ]);
    expect(early.top).toBe(0);
    expect(early.height).toBeGreaterThanOrEqual(1);
    expect(late.top + late.height).toBeLessThanOrEqual(28);
    expect(late.height).toBeGreaterThanOrEqual(1);
  });
});

describe("weekRange", () => {
  it("is Monday to Sunday for a midweek date", () => {
    const w = weekRange("2027-03-03");
    expect(w.from).toBe("2027-03-01");
    expect(w.to).toBe("2027-03-07");
    expect(w.days).toHaveLength(7);
    expect(w.days[0]).toBe("2027-03-01");
  });
  it("treats Sunday as the end of the week", () => {
    expect(weekRange("2027-03-07").from).toBe("2027-03-01");
    expect(weekRange("2027-03-08").from).toBe("2027-03-08");
  });
  it("crosses month and year boundaries", () => {
    expect(weekRange("2026-12-31").days).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  });
});
