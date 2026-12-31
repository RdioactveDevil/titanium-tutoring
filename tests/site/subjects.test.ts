import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { saceBiology, saceChemistry, saceEnglish, saceMethods, sacePhysics } from "../../app/data/subjects/sace";
import { vceMethods } from "../../app/data/subjects/vce-methods";
import sitemap from "../../app/sitemap";

const subjects = [vceMethods, saceMethods, sacePhysics, saceChemistry, saceBiology, saceEnglish];

describe.each(subjects.map((s) => [s.path, s] as const))("%s", (_, s) => {
  it("is a real page, listed in the sitemap", () => {
    expect(existsSync(`app${s.path}/page.tsx`)).toBe(true);
    expect(sitemap().some((e) => e.url.endsWith(s.path))).toBe(true);
  });
  it("lists twelve features and evenly filled folders", () => {
    expect(s.features.groups.map((g) => g.items.length)).toEqual([4, 4, 4]);
    expect(s.topics.folders.map((f) => f.points.length)).toEqual([6, 6, 6, 6]);
  });
  it("has a study score that adds up", () => {
    expect(s.score.parts.reduce((sum, p) => sum + p.percent, 0)).toBe(100);
  });
  it("draws the year inside the chart, with exam prep ending where exams start", () => {
    if (!s.year) return;
    for (const b of [...s.year.bars, s.year.exams]) {
      expect(b.from).toBeLessThan(b.to);
      expect(b.to).toBeLessThanOrEqual(11);
    }
    expect(s.year.bars.at(-1)!.to).toBe(s.year.exams.from);
  });
  it("only talks about its own certificate", () => {
    const text = JSON.stringify(s);
    if (s.path.includes("/sace-")) expect(text).not.toMatch(/VCE|VCAA|\bSACs?\b|study score|Melbourne/);
    else expect(text).not.toMatch(/SACE|\bSATs?\b|Adelaide/);
  });
  it("keeps the founder's Methods story on the Methods pages", () => {
    expect(Boolean(s.founder)).toBe(s.path.endsWith("-methods"));
  });
  it("has photos that exist and no unfilled placeholders", () => {
    expect(existsSync(`public${s.photo.src}`)).toBe(true);
    expect(JSON.stringify(s)).not.toMatch(/\[[A-Z]{3,}|<br|&#/);
  });
});
