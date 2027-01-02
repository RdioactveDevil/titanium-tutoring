import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { posts } from "../../app/data/posts";
import { failureCode, readResult } from "../../app/decoder/result";
import { sections } from "../../app/resources/sace-investigation-guide/sections";

describe("blog posts", () => {
  it("have their own addresses", () => {
    expect(new Set(posts.map((p) => p.slug)).size).toBe(posts.length);
  });
  it.each(posts.map((p) => [p.slug, p] as const))("%s is complete and links to real pages", (_, p) => {
    expect(Number.isNaN(Date.parse(p.date))).toBe(false);
    expect(new Set(p.sections.map((s) => s.heading)).size).toBe(p.sections.length);
    for (const r of p.relatedPrograms) expect(existsSync(`app${r.href}/page.tsx`), r.href).toBe(true);
  });
  it("use the site's voice", () => {
    expect(JSON.stringify([posts, sections])).not.toContain("—");
  });
  it("don't bring back facts we corrected", () => {
    const text = JSON.stringify(posts);
    expect(text).not.toMatch(/Humanities and Social Sciences, Aptitude/);
    expect(text).not.toMatch(/compulsory Research Project/);
    expect(text).not.toMatch(/Mitcham Girls/);
  });
});

describe("report card decoder", () => {
  const good = { overallScore: 71.4, summary: "Doing well.", gaps: [{ topic: "Fractions", explanation: "Needs practice.", severity: "odd", fixTime: "2 weeks" }] };

  it("accepts a complete analysis and tidies it", () => {
    const r = readResult({ ...good, strengths: [{ area: "Art", score: 140 }, { area: "", score: 5 }], resources: [{ title: "Bad", url: "javascript:alert(1)" }, { title: "Good", url: "https://example.com", description: "" }] });
    expect(r?.overallScore).toBe(71);
    expect(r?.gaps[0].severity).toBe("medium");
    expect(r?.strengths).toEqual([{ area: "Art", score: 100 }]);
    expect(r?.resources.map((x) => x.title)).toEqual(["Good"]);
  });
  it.each([[null], [{ error: "Analysis failed" }], [{ ...good, gaps: [] }], [{ ...good, overallScore: undefined }], [{ ...good, summary: "" }]])("refuses %j, so a parent never sees an empty or invented score", (bad) => {
    expect(readResult(bad)).toBeNull();
  });
  it("gives a code for each way the AI service can refuse", () => {
    expect(failureCode(400, "Your credit balance is too low")).toBe("credit");
    expect(failureCode(401, "invalid x-api-key")).toBe("key");
    expect(failureCode(404, "model: x")).toBe("model");
    expect(failureCode(529, "Overloaded")).toBe("busy");
    expect(failureCode(400, undefined)).toBe("ai-400");
  });
  it("has no sample report or sign-up list left in the page", () => {
    const page = readFileSync("app/decoder/page.tsx", "utf8");
    expect(page).not.toMatch(/fallback|localStorage|tt_leads/);
  });
});
