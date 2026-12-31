import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pressPapers } from "../../app/data/press";
import { shortName, testimonials } from "../../app/data/testimonials";
import { goals } from "../../app/contact/goals";
import { enquiryFromForm } from "../../lib/office/enquiry";

describe("contact, results and about", () => {
  it("sends every field the back office reads", () => {
    const form = readFileSync("app/contact/EnquiryForm.tsx", "utf8");
    const reader = enquiryFromForm.toString();
    for (const name of ["name", "student_first_name", "email", "phone", "year", "state", "school", "subject", "message", "company"]) {
      expect(form).toContain(`name="${name}"`);
      if (name !== "company") expect(reader).toMatch(new RegExp(`["'\`]${name}["'\`]`));
    }
  });
  it("never shows a student's surname", () => {
    for (const t of testimonials) {
      if (!t.name.startsWith("Parent of") && t.name !== "Undisclosed") expect(shortName(t)).toMatch(/^\S+ \S\.$/);
    }
  });
  it("only quotes words that are in the full review", () => {
    const plain = (s: string) => s.replace(/[’']/g, "'");
    for (const g of goals) {
      const who = g.name.replace(", student", "");
      const full = plain(testimonials.filter((t) => shortName(t) === who).map((t) => t.q).join(" "));
      // Each sentence starts and ends as the family wrote it; a trimmed aside can fall between.
      for (const s of plain(g.quote).split(/(?<=\.) /)) {
        const words = s.replace(/\.$/, "").split(" ");
        expect(full, s).toContain(words.slice(0, 4).join(" "));
        expect(full, s).toContain(words.slice(-3).join(" "));
      }
    }
  });
  it("has every newspaper page", () => {
    for (const p of pressPapers) for (const f of [p.print, p.online]) expect(existsSync(`public${f}`)).toBe(true);
  });
});
