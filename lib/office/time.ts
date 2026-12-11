import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

export const ADELAIDE_TZ = "Australia/Adelaide";

/** Adelaide-local YYYY-MM-DD for an ISO instant. */
export function adelaideDate(iso: string): string {
  return format(new TZDate(iso, ADELAIDE_TZ), "yyyy-MM-dd");
}

/**
 * Adelaide-local "YYYY-MM-DDTHH:mm" -> ISO UTC instant, DST-correct.
 * Throws on malformed input or a local time that does not exist (spring-forward gap).
 */
export function localDateTimeToIso(local: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) throw new Error("Enter a date and time like 2027-04-04T16:00");
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const t = new TZDate(y, mo - 1, d, h, mi, 0, 0, ADELAIDE_TZ);
  if (Number.isNaN(t.getTime()) || format(t, "yyyy-MM-dd'T'HH:mm") !== local) {
    throw new Error("That date and time does not exist in Adelaide");
  }
  return new Date(t.getTime()).toISOString();
}

/** Monday-start week containing the given YYYY-MM-DD (a plain calendar date, so no DST involved). */
export function weekRange(anyYmd: string): { from: string; to: string; days: string[] } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(anyYmd);
  if (!m) throw new Error("Invalid date");
  const base = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const dow = (new Date(base).getUTCDay() + 6) % 7; // Monday = 0
  const days = Array.from({ length: 7 }, (_, i) => new Date(base + (i - dow) * 86400000).toISOString().slice(0, 10));
  return { from: days[0], to: days[6], days };
}

/** Adds whole days to a YYYY-MM-DD date. */
export function addDays(ymd: string, n: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) throw new Error("Invalid date");
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + n * 86400000).toISOString().slice(0, 10);
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;
function isYmd(s: string | undefined): s is string {
  if (!s || !YMD.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** A from/to filter from query input: invalid fields use the defaults; from > to uses both defaults and sets `reversed`. */
export function pickDateRange(
  rawFrom: string | undefined, rawTo: string | undefined, defaults: { from: string; to: string },
): { from: string; to: string; reversed: boolean } {
  const from = isYmd(rawFrom) ? rawFrom : defaults.from;
  const to = isYmd(rawTo) ? rawTo : defaults.to;
  if (from > to) return { ...defaults, reversed: true };
  return { from, to, reversed: false };
}
