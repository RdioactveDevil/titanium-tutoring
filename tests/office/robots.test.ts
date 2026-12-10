import { describe, expect, it } from "vitest";
import robots from "../../app/robots";

describe("robots", () => {
  it("disallows /office and still disallows /contact/thank-you", () => {
    const rules = robots().rules;
    const list = Array.isArray(rules) ? rules : [rules];
    const disallowed = list.flatMap((r) => (Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []));
    expect(disallowed).toContain("/office");
    expect(disallowed).toContain("/contact/thank-you");
  });
});
