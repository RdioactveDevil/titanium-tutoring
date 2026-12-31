import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { examStrategy } from "../../app/data/programs/exam-strategy";
import { hastExam } from "../../app/data/programs/hast-exam";
import { highSchool } from "../../app/data/programs/high-school";
import { medicalAdmissions } from "../../app/data/programs/medical-school-admissions";
import { middleSchool } from "../../app/data/programs/middle-school";
import { naplan } from "../../app/data/programs/naplan";
import { primarySchool } from "../../app/data/programs/primary-school";
import { ucatPreparation } from "../../app/data/programs/ucat-preparation";
import { answerCovers, currentTab, findAnswer, questionText, visibleTabs } from "../../app/components/site/picker-logic";

const programs = [primarySchool, middleSchool, highSchool, hastExam, medicalAdmissions, naplan, examStrategy, ucatPreparation];

describe.each(programs.map((p) => [p.slug, p] as const))("%s", (_, p) => {
  it("only names tabs that exist, and uses every tab", () => {
    const used = p.picker.answers.flatMap((a) => [...a.tabs, ...(a.extras ?? [])]);
    expect(new Set(used)).toEqual(new Set(Object.keys(p.picker.tabs)));
  });
  it("shows the tapped tile's topic, or asks again", () => {
    for (const answer of p.picker.answers) {
      for (const { topic } of p.tiles) {
        const shown = p.picker.tabs[currentTab(p.picker, answer, topic)].topic;
        if (answerCovers(p.picker, answer, topic)) expect(shown).toBe(topic);
        else expect(p.picker.answers.some((a) => answerCovers(p.picker, a, topic))).toBe(true);
      }
    }
  });
  it("swaps to an answer that exists", () => {
    for (const a of p.picker.answers) if (a.swap) expect(findAnswer(p.picker, a.swap.to)).not.toBeNull();
  });
  it("links to pages that exist", () => {
    const links = [p.path, ...p.related.map((r) => r.href), ...Object.values(p.picker.tabs).flatMap((t) => t.guide ?? [])];
    for (const href of links) expect(existsSync(`app${href}/page.tsx`), href).toBe(true);
  });
  it("has no unfilled placeholders", () => {
    expect(JSON.stringify(p)).not.toMatch(/\[[A-Z]{3,}|<br|&#/);
  });
});

describe("high school picker", () => {
  const { picker, tiles } = highSchool;
  const vic = findAnswer(picker, "vic")!;
  it("adds a subject the state does not list only when its tile was tapped", () => {
    expect(visibleTabs(picker, vic, null)).not.toContain("vce-biology");
    expect(visibleTabs(picker, vic, "biology")).toContain("vce-biology");
  });
  it("puts the tapped subject in the question", () => {
    expect(questionText(picker, tiles, null)).toBe("Where do you go to school?");
    expect(questionText(picker, tiles, "methods")).toBe("Maths Methods, great. Where do you go to school?");
  });
  it("ignores a remembered answer it does not know", () => {
    expect(findAnswer(picker, "nsw")).toBeNull();
  });
});
