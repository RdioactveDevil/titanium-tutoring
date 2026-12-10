import { describe, expect, it } from "vitest";
import { officeNav } from "../../lib/office/auth";

describe("officeNav", () => {
  it("gives admins all eight entries", () => {
    expect(officeNav("admin").map((n) => n.href)).toEqual([
      "/office", "/office/enquiries", "/office/calendar", "/office/families",
      "/office/classes", "/office/tutors", "/office/money", "/office/settings",
    ]);
  });
  it("hides money, families and enquiries from tutors", () => {
    const hrefs = officeNav("tutor").map((n) => n.href);
    expect(hrefs).toEqual(["/office/calendar", "/office/pay"]);
    for (const h of ["/office/money", "/office/families", "/office/enquiries"]) expect(hrefs).not.toContain(h);
  });
});
