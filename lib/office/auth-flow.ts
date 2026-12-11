// Pure helpers for the office sign-in flows (email link sign-up, set password, password reset).
import type { EmailOtpType } from "@supabase/supabase-js";
import { z } from "zod";

export const SET_PASSWORD_NEXT = "/office/set-password";

/** Shown after every sign-up or reset request, whether or not the email is invited or known. */
export const LINK_SENT = "If this email has been invited, we've sent a sign-in link. Check your inbox (and spam folder).";
export const RESET_SENT = "If this email belongs to a staff account, we've sent a link to set a new password. Check your inbox (and spam folder).";

/** Only same-origin relative paths under /office are allowed. */
export function safeNext(next: string | null | undefined): string {
  if (
    next &&
    (next === "/office" || next.startsWith("/office/") || next.startsWith("/office?")) &&
    !next.startsWith("//") &&
    !next.includes("\\")
  ) {
    return next;
  }
  return "/office";
}

const CONFIRM_TYPES = ["signup", "magiclink", "recovery", "email"] as const;

/** The email-link types the office flows produce (sign-up confirmation, magic link, password reset). */
export function confirmType(raw: string | null | undefined): EmailOtpType | null {
  return (CONFIRM_TYPES as readonly string[]).includes(raw ?? "") ? (raw as EmailOtpType) : null;
}

export const emailInput = z.string().trim().toLowerCase().pipe(z.email());

export const setPasswordInput = z
  .object({
    password: z.string().min(10, "Use at least 10 characters").max(200, "Use at most 200 characters"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match", path: ["confirm"] });
