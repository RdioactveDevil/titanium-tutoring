import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = readdirSync("app", { recursive: true, encoding: "utf8" }).filter((f) => /\.(css|tsx)$/.test(f));

describe("fonts", () => {
  it("keeps the logo font to the logo", () => {
    const used = files.flatMap((f) =>
      readFileSync(join("app", f), "utf8").split("\n").filter((l) => /Sifonn|var\(--font-logo\)/.test(l)),
    );
    expect(used.length).toBeGreaterThan(0);
    for (const line of used) expect(line).toMatch(/^\s*(font-family: 'Sifonn Pro';|--font-logo:|\.[\w-]*(brand|wordmark))/);
  });
});
