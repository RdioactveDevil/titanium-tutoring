// Pure helpers for expense receipts (no I/O, safe on client and server).

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
export const MAX_RECEIPT_PX = 1600;

/** Scale (w, h) down so the long side is at most max; never upscales, never returns a zero side. */
export function fitWithin(w: number, h: number, max = MAX_RECEIPT_PX): { w: number; h: number } {
  const long = Math.max(w, h);
  if (long <= max) return { w, h };
  const k = max / long;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** Storage key for a receipt: receipts/<expenseId>/<slug>.<ext>. */
export function receiptPath(expenseId: string, fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) : "";
  const slug = stem.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "receipt";
  return `receipts/${expenseId}/${slug}${ext ? `.${ext}` : ""}`;
}

/** GST contained in a GST-inclusive amount (Australian 10%): a eleventh, rounded to the cent. */
export function gstIncluded(amountCents: number): number {
  return Math.round(amountCents / 11);
}
