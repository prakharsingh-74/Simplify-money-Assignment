import type { Account } from "../types/transactions.ts";
import { merge, normalize, type Book } from "./ledger.ts";
export type Snapshot = {
  book: Book;
  accounts: Account[];
  token?: string;
  at?: number;
  cursor?: string | null;
  base?: string;
};
export const empty = (): Snapshot => ({ book: {}, accounts: [] });
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export async function request(url: string) {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let wait = 700 * 2 ** attempt;
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (response.status === 410) return { expired: true };
      if (response.ok) {
        const body = await response.json();
        if (!Array.isArray(body.items)) throw Error("Missing items");
        return body;
      }
      if (response.status !== 429 && response.status < 500)
        throw RangeError("Invalid request");
      wait = Math.max(
        wait,
        Number(response.headers.get("retry-after")) * 1000 || 0,
      );
    } catch (error) {
      if (error instanceof RangeError || attempt >= 3) throw error;
    } finally {
      clearTimeout(timer);
    }
    if (attempt >= 3) throw Error("Unavailable");
    await sleep(wait);
  }
}
export function singleFlight(task: () => Promise<void>) {
  let current: Promise<void> | undefined;
  return () =>
    (current ??= task().finally(() => {
      current = undefined;
    }));
}
export async function sync(
  previous: Snapshot,
  get: (path: string) => Promise<any>,
  save: (s: Snapshot) => Promise<void>,
) {
  const incoming: Account[] = (await get("/accounts")).items;
  if (!Array.isArray(incoming) || incoming.some((a) => !a.id || !a.last4))
    throw Error("Invalid accounts");
  const accounts =
    JSON.stringify(incoming) === JSON.stringify(previous.accounts)
      ? previous.accounts
      : incoming;
  let state = { ...previous, accounts };
  let rebuilding = false;
  for (;;) {
    let changes = !!state.token || state.cursor === null;
    let cursor = changes ? null : state.cursor;
    const seen = new Set<string>();
    for (;;) {
      const since = state.token || state.base;
      const path = changes
        ? "/transactions/changes?since=" + encodeURIComponent(since!)
        : "/transactions?limit=100";
      const page = await get(
        path + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
      );
      if (page.expired) {
        if (rebuilding || !changes) throw Error("Outdated snapshot");
        state = { ...empty(), accounts };
        rebuilding = true;
        break;
      }
      const next = page.next_cursor;
      if (
        next !== null &&
        (!next || typeof next !== "string" || seen.has(next))
      )
        throw Error("Invalid cursor");
      if (next) seen.add(next);
      for (const row of page.items) if (!row.deleted) normalize(row, accounts);
      // Copy on first write. An empty delta preserves the memoized ledger.
      if (page.items.length && state.book === previous.book)
        state.book = { ...previous.book };
      merge(state.book, page.items);
      cursor = next;
      if (changes) {
        if (!next) {
          if (!page.sync_token) throw Error("Missing token");
          await save({
            book: state.book,
            accounts,
            token: page.sync_token,
            at: Date.now(),
          });
          return;
        }
      } else {
        state.cursor = cursor;
        state.base = page.sync_token || state.base;
        if (!cursor && !state.base) throw Error("Missing base");
        if (!rebuilding) {
          await save({ ...state, book: { ...state.book } });
        }
        if (!cursor) {
          changes = true;
          seen.clear();
        }
      }
    }
  }
}
