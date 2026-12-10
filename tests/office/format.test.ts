import { describe, expect, it } from "vitest";
import { formatAdelaide, formatCents } from "../../lib/office/format";

describe("formatCents", () => {
  it("formats dollars and cents with separators", () => {
    expect(formatCents(123450)).toBe("$1,234.50");
    expect(formatCents(0)).toBe("$0.00");
    expect(formatCents(5)).toBe("$0.05");
  });
  it("puts the minus before the dollar sign", () => {
    expect(formatCents(-2000)).toBe("-$20.00");
  });
});

describe("formatAdelaide", () => {
  it("formats an instant in Adelaide time", () => {
    expect(formatAdelaide("2027-02-28T14:00:00Z", "d MMM yyyy, HH:mm")).toBe("1 Mar 2027, 00:30");
  });
});
