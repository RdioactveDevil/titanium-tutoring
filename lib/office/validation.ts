// Shared zod schemas for office server actions. Money is integer cents.
import { z } from "zod";

/** Postgres int4 max; money columns are integer cents. */
export const MAX_CENTS = 2147483647;

/** Parse a dollar string ("$1,200.00", "70.5") to integer cents via integer math. */
export function parseDollarsToCents(input: string, allowNegative = false): number | null {
  const m = /^(-)?\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(input.trim().replace(/^\$-/, "-$"));
  if (!m) return null;
  const [, neg, whole, frac = ""] = m;
  const cents = Number(whole.replace(/,/g, "")) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  if (cents > MAX_CENTS) return null;
  if (neg && cents === 0) return 0;
  if (neg && !allowNegative) return null;
  return neg ? -cents : cents;
}

export function centsFromDollars(opts: { allowNegative?: boolean } = {}) {
  return z.string().transform((s, ctx) => {
    const c = parseDollarsToCents(s, opts.allowNegative);
    if (c === null) {
      ctx.addIssue({ code: "custom", message: opts.allowNegative ? "Enter an amount like 70 or 70.50 (up to $21,474,836.47)" : "Enter a positive amount like 70 or 70.50 (up to $21,474,836.47)" });
      return z.NEVER;
    }
    return c;
  });
}

export const dateYmd = z.string().refine((s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}, "Enter a valid date");

/** Number field that rejects blank/whitespace instead of coercing it to 0. */
const numField = (label: string) =>
  z
    .union([z.string(), z.number()], { error: `${label} must be a number` })
    .refine((v) => typeof v !== "string" || v.trim() !== "", `${label} is required`)
    .pipe(z.coerce.number({ error: `${label} must be a number` }));

const intField = (min: number, max: number, label: string) =>
  numField(label).pipe(z.number().int(`${label} must be a whole number`).min(min, `${label} must be at least ${min}`).max(max, `${label} must be at most ${max}`));

export const tutorInput = z.object({
  full_name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  phone: z.string().trim().max(40).transform((s) => (s === "" ? null : s)),
  colour: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colour must be a hex value like #1a2b3c"),
  on_costs_pct: numField("On-costs").pipe(z.number().min(0, "On-costs must be 0–100").max(100, "On-costs must be 0–100")),
});

export const inviteInput = z.object({
  full_name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
});

export const rateInput = z.object({
  hourly: centsFromDollars().refine((c) => c > 0, "Hourly rate must be greater than $0"),
  effective_from: dateYmd,
}).transform(({ hourly, effective_from }) => ({ hourly_cents: hourly, effective_from }));

export const termInput = z
  .object({
    name: z.string().trim().min(1, "Term name is required").max(80),
    starts_on: dateYmd,
    ends_on: dateYmd,
  })
  .refine((t) => t.ends_on >= t.starts_on, { message: "End date must be on or after the start date", path: ["ends_on"] });

export const settingsInput = z.object({
  notice_hours: intField(0, 168, "Notice hours"),
  low_hours_threshold: numField("Low-hours threshold").pipe(z.number().min(0, "Low-hours threshold must be 0 or more").max(999.99, "Low-hours threshold must be at most 999.99")),
  stale_enquiry_days: intField(1, 90, "Stale enquiry days"),
  gst_registered: z.boolean(),
});

export const categoryInput = z.string().trim().min(1, "Category name is required").max(80);

/** Optional text: trimmed, empty becomes null. Missing key also becomes null. */
const optText = (max: number) =>
  z.string().trim().max(max).optional().transform((s) => (s === undefined || s === "" ? null : s));

export const familyInput = z.object({
  parent_name: z.string().trim().min(1, "Parent name is required").max(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((s) => (s === undefined || s === "" ? null : s))
    .pipe(z.email("Enter a valid email address").nullable()),
  phone: optText(40),
  other_contacts: optText(500),
  notes: optText(2000),
});

export const studentInput = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(80),
  last_name: optText(80),
  year_level: optText(40),
  school: optText(120),
  subjects: optText(200),
});
