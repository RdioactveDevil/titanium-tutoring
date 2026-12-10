import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

export const ADELAIDE_TZ = "Australia/Adelaide";

/** Adelaide-local YYYY-MM-DD for an ISO instant. */
export function adelaideDate(iso: string): string {
  return format(new TZDate(iso, ADELAIDE_TZ), "yyyy-MM-dd");
}
