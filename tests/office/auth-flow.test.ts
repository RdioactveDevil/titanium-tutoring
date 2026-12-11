import { describe, expect, it } from "vitest";
import { confirmType, emailInput, safeNext, SET_PASSWORD_NEXT, setPasswordInput } from "../../lib/office/auth-flow";

describe("safeNext", () => {
  it("allows office paths, including the set-password step", () => {
    expect(safeNext("/office/set-password")).toBe("/office/set-password");
    expect(safeNext(SET_PASSWORD_NEXT)).toBe("/office/set-password");
    expect(safeNext("/office")).toBe("/office");
  });
  it("falls back to /office for anything off-site or outside the office", () => {
    for (const bad of [null, "", "https://evil.invalid/office", "//evil.invalid", "/office\\..\\x", "/contact", "/officex"]) {
      expect(safeNext(bad)).toBe("/office");
    }
  });
});

describe("confirmType", () => {
  it("accepts the types the office email links produce", () => {
    for (const t of ["signup", "magiclink", "recovery", "email"]) expect(confirmType(t)).toBe(t);
  });
  it("rejects anything else", () => {
    for (const t of [null, "", "invite", "email_change", "sms", "SIGNUP"]) expect(confirmType(t)).toBeNull();
  });
});

describe("setPasswordInput", () => {
  it("needs at least 10 characters and a matching confirmation", () => {
    expect(setPasswordInput.safeParse({ password: "short", confirm: "short" }).success).toBe(false);
    expect(setPasswordInput.safeParse({ password: "long enough pw", confirm: "long enough px" }).success).toBe(false);
    expect(setPasswordInput.safeParse({ password: "long enough pw", confirm: "long enough pw" }).success).toBe(true);
  });
});

describe("emailInput", () => {
  it("normalises and validates", () => {
    expect(emailInput.parse("  Someone@Example.INVALID ")).toBe("someone@example.invalid");
    expect(emailInput.safeParse("nope").success).toBe(false);
  });
});
