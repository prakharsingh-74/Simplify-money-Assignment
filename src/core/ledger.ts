import type { Raw, Account } from "../types/transactions.ts";
export function paise(value: string) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw Error("Invalid decimal");
  return Number(match[1] + (match[2] || "").padEnd(2, "0"));
}
export function money(n: number, currency = "INR") {
  const digits = String(Math.abs(n)).padStart(3, "0");
  const whole = digits.slice(0, -2);
  const head = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return (
    (n < 0 ? "−" : "") +
    (currency === "INR" ? "₹" : currency + " ") +
    (head ? head + "," : "") +
    whole.slice(-3) +
    "." +
    digits.slice(-2)
  );
}
export const ist = (ms: number) => new Date(ms + 330 * 60000).toISOString();
export const clean = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s./*#_@&:()|,-]+/g, " ")
    .trim();
export function normalize(raw: Raw, accounts: Account[]) {
  const modern = raw.occurred_at != null;
  const time = modern ? Date.parse(raw.occurred_at) : raw.txn_time * 1000;
  const date = ist(time);
  const currency = raw.currency ?? "INR";
  const original = modern ? raw.amount_minor : paise(raw.amount);
  const amount = currency === "INR" ? original : (raw.fx?.inr_minor ?? null);
  const direction = modern
    ? raw.direction
    : raw.type === "DR"
      ? "debit"
      : raw.type === "CR"
        ? "credit"
        : "";
  if (
    !Number.isSafeInteger(original) ||
    original < 0 ||
    (amount !== null && (!Number.isSafeInteger(amount) || amount < 0)) ||
    !["debit", "credit"].includes(direction) ||
    !raw.id ||
    !raw.status
  )
    throw Error("Invalid payment");
  const matches = accounts.filter((a) =>
    modern ? a.id === raw.account_id : a.last4 === String(raw.account),
  );
  const account = matches.length === 1 ? matches[0] : undefined;
  const own =
    raw.counterparty?.type === "OWN_ACCOUNT" ||
    accounts.some((a) => a.last4 === String(raw.linked_account));
  const merchant =
    String(raw.merchant ?? raw.merchant_name ?? "").trim() ||
    "Unknown merchant";
  const debit = direction === "debit";
  const reason = own
    ? "Own transfer"
    : raw.status !== "POSTED"
      ? raw.status
      : amount === null
        ? "No INR rate"
        : "";
  return {
    raw,
    id: String(raw.id),
    time,
    date,
    month: date.slice(0, 7),
    original,
    currency,
    amount,
    account,
    merchant,
    search: clean(merchant),
    debit,
    reason,
    category: String(raw.category || "Other").replace(/_/g, " "),
  };
}
export type Payment = ReturnType<typeof normalize>;
export type Book = Record<string, Raw>;
export function merge(book: Book, rows: Raw[]) {
  for (const row of rows) {
    const key = "$" + row.id;
    const old = book[key];
    const version = (r: Raw) => (r.updated_at ? Date.parse(r.updated_at) : 0);
    if (!row.id || !Number.isFinite(version(row)))
      throw Error("Invalid version");
    if (
      !old ||
      version(row) > version(old) ||
      (version(row) === version(old) && row.deleted)
    )
      book[key] = row;
  }
}
export function ledger(book: Book, accounts: Account[]) {
  const rows = Object.values(book)
    .filter((r) => !r.deleted)
    .map((r) => normalize(r, accounts))
    .sort((a, b) => b.time - a.time || a.id.localeCompare(b.id));
  const months: Record<
    string,
    { spend: number; income: number; items: Payment[] }
  > = {};
  for (const t of rows) {
    const m = (months[t.month] ??= { spend: 0, income: 0, items: [] });
    m.items.push(t);
    if (!t.reason) m[t.debit ? "spend" : "income"] += t.amount;
  }
  return { rows, months };
}
