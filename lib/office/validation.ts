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

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "Invalid id");

const blank = (v: unknown) => typeof v === "string" && v.trim() === "";

export const classInput = z
  .object({
    name: z.string().trim().min(1, "Class name is required").max(120),
    subject: optText(120),
    kind: z.enum(["one_to_one", "group"], { error: "Choose one-to-one or group" }),
    mode: z.enum(["online", "in_person"], { error: "Choose online or in person" }),
    location: optText(200),
    gradefarm_link: optText(500),
    tutor_id: uuid,
    weekday: z.preprocess((v) => (v === undefined || blank(v) ? null : v), z.union([z.null(), intField(0, 6, "Weekday")])),
    start_time: z
      .string()
      .trim()
      .optional()
      .transform((s) => (s === undefined || s === "" ? null : s))
      .pipe(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time like 16:00").nullable()),
    duration_minutes: intField(15, 300, "Duration"),
    starts_on: dateYmd,
    ends_on: z
      .string()
      .trim()
      .optional()
      .transform((s) => (s === undefined || s === "" ? null : s))
      .pipe(dateYmd.nullable()),
  })
  .refine((c) => (c.weekday === null) === (c.start_time === null), {
    message: "Set both a weekday and a start time for a weekly class, or leave both blank for a one-off class",
    path: ["start_time"],
  })
  .refine((c) => c.ends_on === null || c.ends_on >= c.starts_on, { message: "End date must be on or after the start date", path: ["ends_on"] });

export const PRICINGS = ["per_lesson", "per_term", "hour_pack"] as const;

export const enrolInput = z
  .object({
    student_id: uuid,
    class_id: uuid,
    starts_on: dateYmd,
    pricing: z.enum(PRICINGS, { error: "Choose a pricing type" }),
    dollars: z.string().optional().default(""),
  })
  .transform((v, ctx) => {
    const { dollars, ...rest } = v;
    if (v.pricing === "hour_pack") return { ...rest, rate_cents: null as number | null, term_fee_cents: null as number | null };
    const label = v.pricing === "per_lesson" ? "rate per lesson" : "fee per term";
    if (dollars.trim() === "") {
      ctx.addIssue({ code: "custom", message: `Enter the ${label}`, path: ["dollars"] });
      return z.NEVER;
    }
    const c = centsFromDollars().safeParse(dollars);
    if (!c.success) {
      ctx.addIssue({ code: "custom", message: c.error.issues[0]?.message ?? "Invalid amount", path: ["dollars"] });
      return z.NEVER;
    }
    if (v.pricing === "per_lesson") {
      if (c.data <= 0) {
        ctx.addIssue({ code: "custom", message: "Rate per lesson must be greater than $0", path: ["dollars"] });
        return z.NEVER;
      }
      return { ...rest, rate_cents: c.data as number | null, term_fee_cents: null as number | null };
    }
    return { ...rest, rate_cents: null as number | null, term_fee_cents: c.data as number | null };
  });

export const PAYMENT_METHODS = ["bank_transfer", "cash", "card", "other"] as const;

export const paymentInput = z
  .object({
    received_on: dateYmd,
    dollars: centsFromDollars().refine((c) => c > 0, "Payment must be greater than $0"),
    method: z.enum(PAYMENT_METHODS, { error: "Choose a payment method" }),
    reference: optText(200),
    note: optText(500),
  })
  .transform(({ dollars, ...rest }) => ({ ...rest, amount_cents: dollars }));

export const packInput = z
  .object({
    sold_on: dateYmd,
    hours: numField("Hours").pipe(
      z
        .number()
        .gt(0, "Hours must be greater than 0")
        .max(9999.99, "Hours must be at most 9999.99")
        .refine((h) => Math.abs(h * 100 - Math.round(h * 100)) < 1e-6, "Hours can have at most 2 decimal places"),
    ),
    dollars: centsFromDollars(),
    note: optText(500),
  })
  .transform(({ dollars, hours, ...rest }) => ({ ...rest, hours: Math.round(hours * 100) / 100, price_cents: dollars }));

export const adjustmentInput = z
  .object({
    on_date: dateYmd,
    kind: z.enum(["charge", "credit"], { error: "Choose charge or credit" }),
    dollars: centsFromDollars().refine((c) => c > 0, "Amount must be greater than $0"),
    note: z.string().trim().min(1, "A note is required").max(500),
  })
  .transform(({ dollars, kind, ...rest }) => ({ ...rest, kind, amount_cents: kind === "credit" ? -dollars : dollars }));

export const expenseInput = z
  .object({
    spent_on: dateYmd,
    amount: centsFromDollars().refine((c) => c > 0, "Amount must be greater than $0"),
    gst: z.string().optional().transform((s) => ((s ?? "").trim() === "" ? "0" : s!)).pipe(centsFromDollars()),
    category_id: uuid,
    supplier: z.string().trim().max(120, "Supplier must be at most 120 characters").optional().transform((s) => (s === undefined || s === "" ? null : s)),
    note: z.string().trim().max(500, "Note must be at most 500 characters").optional().transform((s) => (s === undefined || s === "" ? null : s)),
  })
  .refine((e) => e.gst <= e.amount, { message: "GST can't be more than the amount", path: ["gst"] })
  .transform(({ amount, gst, ...rest }) => ({ ...rest, amount_cents: amount, gst_cents: gst }));
