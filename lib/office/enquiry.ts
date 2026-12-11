import type { Enquiry } from "./types";

export type EnquiryPayload = {
  parent_name: string;
  student_first_name: string;
  year_level: string;
  school: string;
  subject: string;
  state: string;
  email: string;
  phone: string;
  message: string;
};

type Source = FormData | Record<string, string>;

function read(src: Source, key: string): string {
  const v = src instanceof FormData ? src.get(key) : src[key];
  return typeof v === "string" ? v.trim() : "";
}

/** Maps the public contact form's field names to the enquiry payload. Valid = parent name plus email or phone (same rule as the DB). */
export function enquiryFromForm(fd: Source): { ok: true; value: EnquiryPayload } | { ok: false; reason: "honeypot" | "invalid" } {
  if (read(fd, "company") !== "") return { ok: false, reason: "honeypot" };
  const value: EnquiryPayload = {
    parent_name: read(fd, "name"),
    student_first_name: read(fd, "student_first_name"),
    year_level: read(fd, "year"),
    school: read(fd, "school"),
    subject: read(fd, "subject"),
    state: read(fd, "state"),
    email: read(fd, "email"),
    phone: read(fd, "phone"),
    message: read(fd, "message"),
  };
  if (!value.parent_name || (!value.email && !value.phone)) return { ok: false, reason: "invalid" };
  return { ok: true, value };
}

/** In-memory fixed-window limiter. Returns true if the request is allowed. Per server instance only. */
export function createRateLimiter(limit: number, windowMs: number): (key: string, now?: number) => boolean {
  const hits = new Map<string, number[]>();
  return (key, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    return true;
  };
}

/** Oldest `last_contacted_at ?? created_at` first. */
export function sortForColumn<T extends Pick<Enquiry, "last_contacted_at" | "created_at">>(enquiries: T[]): T[] {
  const t = (e: T) => new Date(e.last_contacted_at ?? e.created_at).getTime();
  return [...enquiries].sort((a, b) => t(a) - t(b));
}

/** Whole days from one Adelaide YYYY-MM-DD to another (calendar dates, so DST cannot skew it). */
export function daysBetweenYmd(fromYmd: string, toYmd: string): number {
  const ms = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(toYmd) - ms(fromYmd)) / 86_400_000);
}

/**
 * The client address to rate-limit on. The leftmost X-Forwarded-For entry is whatever the client
 * sent, so use the host-set x-real-ip, else the rightmost X-Forwarded-For entry (added by our proxy).
 */
export function clientIp(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const parts = (headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] ?? "unknown";
}
