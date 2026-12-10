import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { ADELAIDE_TZ } from "./time";

/** 123450 -> "$1,234.50"; -2000 -> "-$20.00". */
export function formatCents(cents: number): string {
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const rest = String(abs % 100).padStart(2, "0");
  return `${cents < 0 ? "-" : ""}$${dollars}.${rest}`;
}

/** Format an ISO instant in Adelaide time using a date-fns pattern. */
export function formatAdelaide(iso: string, pattern: string): string {
  return format(new TZDate(iso, ADELAIDE_TZ), pattern);
}
