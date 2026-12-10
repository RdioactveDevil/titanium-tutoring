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
