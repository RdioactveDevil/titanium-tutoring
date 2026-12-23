import { describe, expect, it } from "vitest";
import { FOUNDING_HOURLY, FOUNDING_PLACES, HOURLY, WEEKLY_HOURS, dollars, extrasTotal, faqs, subjects } from "../../app/programs/medmaxxers/data";
import sitemap from "../../app/sitemap";

describe("MedMaxxers page data", () => {
  it.each([FOUNDING_HOURLY, HOURLY])("quotes a term total that matches $%i an hour", (hourly) => {
    expect(faqs[0].a).toContain(`${dollars(hourly * WEEKLY_HOURS * 10)} for a 10-week term, at $${hourly} an hour`);
    expect(faqs[1].a).toContain(`$${hourly} an hour`);
  });
  it("explains the founding places and shows cents only when needed", () => {
    expect(faqs[1].a).toContain(`first ${FOUNDING_PLACES} families`);
    expect(dollars(FOUNDING_HOURLY * WEEKLY_HOURS)).toBe("$247.50");
    expect(dollars(HOURLY * WEEKLY_HOURS)).toBe("$270");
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
