import { describe, expect, it } from "vitest";
import { clientIp, createRateLimiter, daysBetweenYmd, enquiryFromForm, sortForColumn } from "../../lib/office/enquiry";
import type { Enquiry } from "../../lib/office/types";

const base = {
  name: "TEST Parent", student_first_name: "TESTKid", year: "Year 9", school: "TEST High", subject: "Maths",
  state: "South Australia", email: "t@example.invalid", phone: "0400 000 000", message: "Hi",
};

describe("enquiryFromForm", () => {
  it("maps the contact form field names", () => {
    const r = enquiryFromForm(base);
    expect(r).toEqual({
      ok: true,
      value: {
        parent_name: "TEST Parent", student_first_name: "TESTKid", year_level: "Year 9", school: "TEST High", subject: "Maths",
        state: "South Australia", email: "t@example.invalid", phone: "0400 000 000", message: "Hi",
      },
    });
  });
  it("reads FormData too", () => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(base)) fd.set(k, v);
    expect(enquiryFromForm(fd).ok).toBe(true);
  });
  it("detects the honeypot", () => {
    expect(enquiryFromForm({ ...base, company: "Spam Inc" })).toEqual({ ok: false, reason: "honeypot" });
  });
  it("ignores a blank honeypot", () => {
    expect(enquiryFromForm({ ...base, company: "" }).ok).toBe(true);
  });
  it("is invalid without email and phone", () => {
    expect(enquiryFromForm({ name: "A", email: "  ", phone: "" })).toEqual({ ok: false, reason: "invalid" });
  });
  it("is invalid without a parent name", () => {
    expect(enquiryFromForm({ name: "   ", email: "a@b.invalid" })).toEqual({ ok: false, reason: "invalid" });
  });
  it("accepts phone alone", () => {
    expect(enquiryFromForm({ name: "A", phone: "123" }).ok).toBe(true);
  });
});

describe("createRateLimiter", () => {
  it("allows 5, blocks the 6th, allows again after the window", () => {
    const allow = createRateLimiter(5, 600_000);
    for (let i = 0; i < 5; i++) expect(allow("ip", 1000 + i)).toBe(true);
    expect(allow("ip", 1010)).toBe(false);
    expect(allow("other", 1010)).toBe(true);
    expect(allow("ip", 1000 + 600_001)).toBe(true);
  });
});

describe("sortForColumn", () => {
  const e = (id: string, created: string, last: string | null) => ({ id, created_at: created, last_contacted_at: last }) as Enquiry;
  it("puts never-contacted old cards first", () => {
    const out = sortForColumn([
      e("recent", "2026-12-01T00:00:00Z", "2026-12-09T00:00:00Z"),
      e("old-never", "2026-10-01T00:00:00Z", null),
      e("new-never", "2026-12-08T00:00:00Z", null),
    ]);
    expect(out.map((x) => x.id)).toEqual(["old-never", "new-never", "recent"]);
  });
});

describe("daysBetweenYmd", () => {
  it("counts calendar days across a DST change", () => {
    expect(daysBetweenYmd("2027-04-03", "2027-04-05")).toBe(2);
    expect(daysBetweenYmd("2026-12-10", "2026-12-10")).toBe(0);
  });
});

describe("clientIp", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("prefers x-real-ip (set by the host, not the client)", () => {
    expect(clientIp(h({ "x-real-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.1, 203.0.113.9" }))).toBe("203.0.113.9");
  });
  it("otherwise uses the rightmost X-Forwarded-For entry, which the client cannot forge", () => {
    expect(clientIp(h({ "x-forwarded-for": "1.2.3.4, 198.51.100.7,203.0.113.5 " }))).toBe("203.0.113.5");
    expect(clientIp(h({ "x-forwarded-for": "203.0.113.5" }))).toBe("203.0.113.5");
  });
  it("falls back to 'unknown'", () => {
    expect(clientIp(h({}))).toBe("unknown");
    expect(clientIp(h({ "x-forwarded-for": " , " }))).toBe("unknown");
  });
});
