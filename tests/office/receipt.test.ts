import { describe, expect, it } from "vitest";
import { fitWithin, gstIncluded, receiptPath } from "../../lib/office/receipt";

describe("fitWithin", () => {
  it("scales the long side down to the max, keeping aspect", () => {
    expect(fitWithin(4000, 3000)).toEqual({ w: 1600, h: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ w: 1200, h: 1600 });
  });
  it("leaves small images unchanged", () => {
    expect(fitWithin(800, 600)).toEqual({ w: 800, h: 600 });
  });
  it("never returns a zero side", () => {
    expect(fitWithin(10000, 1)).toEqual({ w: 1600, h: 1 });
  });
});

describe("receiptPath", () => {
  it("slugs the file name under the expense folder", () => {
    expect(receiptPath("e1", "My Receipt.PDF")).toBe("receipts/e1/my-receipt.pdf");
  });
  it("falls back when the name has no usable characters", () => {
    expect(receiptPath("e1", "???.jpg")).toBe("receipts/e1/receipt.jpg");
  });
  it("drops directory parts and odd extensions", () => {
    expect(receiptPath("e1", "../../x y.JPEG")).toBe("receipts/e1/x-y.jpeg");
  });
});

describe("gstIncluded", () => {
  it("is a eleventh of the amount, rounded", () => {
    expect(gstIncluded(1100)).toBe(100);
    expect(gstIncluded(1000)).toBe(91);
    expect(gstIncluded(0)).toBe(0);
  });
});
