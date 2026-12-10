import { describe, expect, it } from "vitest";
import { all } from "../../lib/office/data/money";

function fakeClient(total: number) {
  const calls: { table: string; order: string[]; ranges: [number, number][] } = { table: "", order: [], ranges: [] };
  const client = {
    from(table: string) {
      calls.table = table;
      const q = {
        select: () => q,
        gte: (c: string, v: string) => { calls.order.push(`gte:${c}:${v}`); return q; },
        order: (c: string) => { calls.order.push(c); return q; },
        range: (a: number, b: number) => {
          calls.ranges.push([a, b]);
          const n = Math.max(0, Math.min(b, total - 1) - a + 1);
          return Promise.resolve({ data: Array.from({ length: n }, (_, i) => ({ i: a + i })), error: null });
        },
      };
      return q;
    },
  };
  return { client: client as never, calls };
}

describe("all() paging helper", () => {
  it("applies every order column on every page and returns each row once", async () => {
    const { client, calls } = fakeClient(2500);
    const rows = await all<{ i: number }>(client, "lesson_students", "lesson_id", ["lesson_id", "student_id"]);
    expect(rows).toHaveLength(2500);
    expect(new Set(rows.map((r) => r.i)).size).toBe(2500);
    expect(calls.ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
    expect(calls.order).toEqual(["lesson_id", "student_id", "lesson_id", "student_id", "lesson_id", "student_id"]);
  });

  it("applies the filter to every page", async () => {
    const { client, calls } = fakeClient(1500);
    const rows = await all<{ i: number }>(client, "lessons", "id", ["id"], (q) => q.gte("starts_at", "2026-12-01"));
    expect(rows).toHaveLength(1500);
    expect(calls.order).toEqual(["gte:starts_at:2026-12-01", "id", "gte:starts_at:2026-12-01", "id"]);
  });
});
