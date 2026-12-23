import { describe, expect, it } from "vitest";
import { HOURLY, extrasTotal, faqs, subjects } from "../../app/programs/medmaxxers/data";
import sitemap from "../../app/sitemap";

describe("MedMaxxers page data", () => {
  it("quotes a term total that matches the hourly price", () => {
    const term = 3 * 1.5 * 10 * HOURLY;
    expect(faqs[0].a).toContain(`$${term.toLocaleString("en-AU")} for a 10-week term`);
    expect(faqs[0].a).toContain(`$${HOURLY} an hour`);
  });
  it("adds the extras up to $1,080 a term", () => {
    expect(extrasTotal).toBe(1080);
  });
  it("fills all three folders evenly", () => {
    expect(subjects.map((s) => s.features.length)).toEqual([12, 12, 12]);
  });
  it("is in the sitemap", () => {
    expect(sitemap().some((e) => e.url.endsWith("/programs/medmaxxers"))).toBe(true);
  });
});
