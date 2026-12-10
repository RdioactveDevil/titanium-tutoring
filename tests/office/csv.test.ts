import { describe, expect, it } from "vitest";
import { toCsv } from "../../lib/office/csv";

const cols = [
  { key: "name", header: "Name" },
  { key: "amount", header: "Amount" },
];

describe("toCsv", () => {
  it("writes a header row and CRLF line endings", () => {
    expect(toCsv([{ name: "Ann", amount: 100 }], cols)).toBe("Name,Amount\r\nAnn,1.00\r\n");
  });

  it("writes cents as dollars with two decimals", () => {
    const out = toCsv([{ name: "a", amount: 123450 }, { name: "b", amount: -1250 }, { name: "c", amount: 0 }, { name: "d", amount: 5 }], cols);
    expect(out).toBe("Name,Amount\r\na,1234.50\r\nb,-12.50\r\nc,0.00\r\nd,0.05\r\n");
  });

  it("quotes commas, quotes and newlines", () => {
    const out = toCsv([{ name: 'Smith, "Bob"', amount: 1250 }, { name: "line1\nline2", amount: 0 }, { name: "cr\rx", amount: 0 }], cols);
    expect(out).toBe('Name,Amount\r\n"Smith, ""Bob""",12.50\r\n"line1\nline2",0.00\r\n"cr\rx",0.00\r\n');
  });

  it("neutralises spreadsheet formula injection in text cells", () => {
    const out = toCsv([{ name: "=1+1", amount: 0 }, { name: "+x", amount: 0 }, { name: "-x", amount: 0 }, { name: "@SUM(A1)", amount: 0 }, { name: "\tx", amount: 0 }], cols);
    expect(out).toBe("Name,Amount\r\n'=1+1,0.00\r\n'+x,0.00\r\n'-x,0.00\r\n'@SUM(A1),0.00\r\n'\tx,0.00\r\n");
  });

  it("does not prefix negative numbers", () => {
    expect(toCsv([{ name: "x", amount: -100 }], cols)).toContain("x,-1.00");
  });

  it("returns only the header for no rows", () => {
    expect(toCsv([], cols)).toBe("Name,Amount\r\n");
  });
});
