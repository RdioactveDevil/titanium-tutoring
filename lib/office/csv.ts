// CSV export helpers. Number cells are integer cents and are written as dollars ("1234.50").

function dollars(cents: number): string {
  const c = Math.round(cents);
  const abs = Math.abs(c);
  return `${c < 0 ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

function cell(value: string | number): string {
  let s = typeof value === "number" ? dollars(value) : value;
  // Formula injection guard: names and notes can come from the public enquiry form.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** RFC 4180 CSV with CRLF line endings and a header row. */
export function toCsv(rows: Record<string, string | number>[], columns: { key: string; header: string }[]): string {
  const lines = [columns.map((c) => cell(c.header)).join(",")];
  for (const row of rows) lines.push(columns.map((c) => cell(row[c.key] ?? "")).join(","));
  return lines.join("\r\n") + "\r\n";
}
