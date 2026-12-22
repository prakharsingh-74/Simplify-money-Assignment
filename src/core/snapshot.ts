import type { Payment } from "./ledger.ts";

// Anchor the overview to the feed rather than the phone's current date.
export function snapshot(rows: Payment[]) {
  if (!rows.length) return null;
  const latest = rows[0].date.slice(0, 10);
  const previous = new Date(Date.parse(latest + "T00:00:00Z") - 86400000)
    .toISOString()
    .slice(0, 10);
  const month = latest.slice(0, 7);
  const seen = new Set<string>();
  const repeats: Payment[] = [];
  const payments: Payment[] = [];
  let spent = 0;
  for (const t of rows) {
    const date = t.date.slice(0, 10);
    if (!t.debit || t.reason) continue;
    if (date === previous) {
      spent += t.amount;
      payments.push(t);
    }
    if (t.month !== month || !t.search || t.merchant === "Unknown merchant")
      continue;
    const key = JSON.stringify([
      date,
      t.account?.id ?? t.raw.account_id ?? t.raw.account,
      t.search,
      t.currency,
      t.original,
    ]);
    if (seen.has(key)) repeats.push(t);
    seen.add(key);
  }
  return { latest, previous, month, spent, payments, repeats };
}
