/**
 * Reconciliation (masterplan D4): match provider statement rows to platform payments
 * and payouts; everything else becomes an exception with a reason.
 */

export type StatementRow = { reference: string; amount: number; date?: string };
export type PlatformRecord = { id: string; reference: string; amount: number; kind: "payment" | "payout" };
export type ExceptionReason = "missing_in_platform" | "missing_in_statement" | "amount_mismatch" | "duplicate";

export type ReconResult = {
  matches: { reference: string; recordId: string; kind: PlatformRecord["kind"]; amount: number }[];
  exceptions: { reference: string; amount: number | null; reason: ExceptionReason; detail?: Record<string, unknown> }[];
};

export function reconcile(rows: StatementRow[], records: PlatformRecord[]): ReconResult {
  const byRef = new Map(records.map((r) => [r.reference, r]));
  const seen = new Set<string>();
  const out: ReconResult = { matches: [], exceptions: [] };
  for (const row of rows) {
    if (seen.has(row.reference)) {
      out.exceptions.push({ reference: row.reference, amount: row.amount, reason: "duplicate" });
      continue;
    }
    seen.add(row.reference);
    const rec = byRef.get(row.reference);
    if (!rec) out.exceptions.push({ reference: row.reference, amount: row.amount, reason: "missing_in_platform" });
    else if (rec.amount !== row.amount) out.exceptions.push({ reference: row.reference, amount: row.amount, reason: "amount_mismatch", detail: { platform: rec.amount } });
    else out.matches.push({ reference: row.reference, recordId: rec.id, kind: rec.kind, amount: row.amount });
  }
  for (const rec of records) if (!seen.has(rec.reference)) out.exceptions.push({ reference: rec.reference, amount: rec.amount, reason: "missing_in_statement" });
  return out;
}

/**
 * Parse a simple CSV statement: header row with `reference` and `amount` (minor units)
 * columns; optional `date`. Provider-specific parsers (M-Pesa org statement, PSP
 * settlement report) map into this shape.
 */
export function parseStatementCsv(csv: string): StatementRow[] {
  const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const head = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
  const ri = head.indexOf("reference");
  const ai = head.indexOf("amount");
  const di = head.indexOf("date");
  if (ri < 0 || ai < 0) throw new Error("CSV needs 'reference' and 'amount' columns");
  return lines.slice(1).map((l, n) => {
    const cols = l.split(",").map((c) => c.trim());
    const amount = Number(cols[ai]);
    if (!Number.isInteger(amount)) throw new Error(`Row ${n + 2}: amount must be an integer in minor units`);
    return { reference: cols[ri]!, amount, date: di >= 0 ? cols[di] : undefined };
  });
}
