import { TZDate } from "@date-fns/tz";
import { ADELAIDE_TZ } from "./time";

export type LayoutInput = { id: string; startsAt: string; durationMinutes: number };
export type Laid = { id: string; top: number; height: number; column: number; columns: number };

/** Visible hours span from dayStartHour for this many hours (07:00 to 21:00). */
export const DAY_HOURS = 14;

/**
 * Positions one day's lessons in slot units from dayStartHour (Adelaide time).
 * Lessons outside the visible window are clamped into it. Overlapping lessons share the width.
 */
export function layoutDay(lessons: LayoutInput[], dayStartHour = 7, slotMinutes = 30): Laid[] {
  const total = (DAY_HOURS * 60) / slotMinutes;
  const items = lessons
    .map((l) => {
      const t = new TZDate(l.startsAt, ADELAIDE_TZ);
      const startMin = t.getHours() * 60 + t.getMinutes() - dayStartHour * 60;
      let top = startMin / slotMinutes;
      let height = Math.max(l.durationMinutes / slotMinutes, 1);
      top = Math.min(Math.max(top, 0), total - 1);
      height = Math.min(height, total - top);
      return { id: l.id, top, height, column: 0, columns: 1 };
    })
    .sort((a, b) => a.top - b.top || b.height - a.height);

  // Group into clusters of transitively overlapping lessons, then assign columns greedily.
  let cluster: typeof items = [];
  let clusterEnd = -Infinity;
  const flush = () => {
    const colEnds: number[] = [];
    for (const it of cluster) {
      let c = colEnds.findIndex((e) => e <= it.top);
      if (c === -1) c = colEnds.length;
      colEnds[c] = it.top + it.height;
      it.column = c;
    }
    for (const it of cluster) it.columns = colEnds.length;
    cluster = [];
  };
  for (const it of items) {
    if (cluster.length && it.top >= clusterEnd) flush();
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, it.top + it.height);
  }
  if (cluster.length) flush();
  return items;
}
