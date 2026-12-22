import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ledger, merge, paise, money, ist, clean } from "../src/core/ledger.ts";
import { sync, empty, singleFlight, request } from "../src/core/sync.ts";
const fixture = (name) =>
  JSON.parse(
    readFileSync(
      (process.env.FIXTURES || "mock/fixtures") + "/" + name + ".json",
    ),
  );
const accounts = fixture("accounts"),
  rows = fixture("transactions"),
  changes = fixture("changes");
function verify(book) {
  const { months, rows } = ledger(book, accounts),
    expected = fixture("checkpoint");
  assert.equal(rows.length, expected.transaction_count);
  assert.deepEqual(
    Object.keys(months).sort(),
    Object.keys(expected.months).sort(),
  );
  for (const [key, m] of Object.entries(months)) {
    assert.equal(m.spend, paise(expected.months[key].spend), key + " spend");
    assert.equal(m.income, paise(expected.months[key].income), key + " income");
  }
}
test("entire history, boundary duplicates and reverse change replay", () => {
  const book = {};
  merge(book, rows);
  merge(book, rows);
  merge(book, changes);
  merge(book, [...changes].reverse());
  verify(book);
});
test("paise, Indian grouping, normalized search and India midnight", () => {
  assert.equal(money(paise("1234567.8")), "₹12,34,567.80");
  assert.equal(ist(Date.parse("2026-01-31T18:30Z")).slice(0, 10), "2026-02-01");
  assert.equal(clean(" UPI/Chai   POINT "), "upi chai point");
});
test("tombstones survive older replay", () => {
  let b = {};
  merge(b, [
    { id: "a", deleted: true, updated_at: "2026-03-01" },
    { id: "a", updated_at: "2026-02-01" },
  ]);
  assert.equal(b.$a.deleted, true);
});
test("resume interrupted pagination and replace expired cache only when complete", async () => {
  let state = empty(),
    saved = async (s) => {
      state = s;
    };
  let pages = [
    { items: accounts },
    { items: rows.slice(0, 5), sync_token: "a", next_cursor: "x" },
  ];
  await assert.rejects(sync(state, async () => pages.shift(), saved));
  assert.equal(state.cursor, "x");
  pages = [
    { items: accounts },
    { items: rows.slice(4), sync_token: "a", next_cursor: null },
    { items: changes, sync_token: "b", next_cursor: null },
  ];
  await sync(state, async () => pages.shift(), saved);
  verify(state.book);
  const good = state;
  pages = [
    { items: accounts },
    { expired: true },
    { items: rows.slice(0, 1), next_cursor: "x" },
  ];
  await assert.rejects(sync(state, async () => pages.shift(), saved));
  assert.equal(state, good);
  pages = [
    { items: accounts },
    { expired: true },
    { items: rows, sync_token: "a", next_cursor: null },
    { items: changes, sync_token: "c", next_cursor: null },
  ];
  await sync(state, async () => pages.shift(), saved);
  verify(state.book);
  assert.equal(state.token, "c");
});
test("races coalesce", async () => {
  let calls = 0;
  const refresh = singleFlight(async () => {
    calls++;
  });
  await Promise.all([refresh(), refresh()]);
  assert.equal(calls, 1);
});
if (process.env.LIVE)
  test("live server including failures and incremental refresh", async () => {
    let state = empty();
    for (let i = 0; i < 2; i++) {
      await sync(
        state,
        (path) => request(process.env.LIVE + path),
        async (s) => {
          state = s;
        },
      );
      verify(state.book);
    }
  });
const sample = {
  id: "one",
  account_id: "a",
  amount_minor: 101,
  currency: "INR",
  occurred_at: "2026-03-31T18:30:00Z",
  updated_at: "2026-04-01T00:00:00Z",
  direction: "debit",
  status: "POSTED",
  merchant: "Cafe",
};
const banks = [
  { id: "a", last4: "0001" },
  { id: "b", last4: "0002" },
];
function synthetic(...items) {
  const book = {};
  merge(
    book,
    items.map((item, i) => ({ ...sample, id: String(i), ...item })),
  );
  return ledger(book, banks);
}
test("distinct identical purchases survive overlap and cross midnight in India", () => {
  const l = synthetic(
    { id: "x" },
    { id: "y" },
    { id: "x" },
    { occurred_at: "2026-03-31T18:29:59Z" },
  );
  assert.equal(l.rows.length, 3);
  assert.equal(l.months["2026-03"].spend, 101);
  assert.equal(l.months["2026-04"].spend, 202);
});
test("both own legs and pending stay visible while external transfer and refund count", () => {
  const l = synthetic(
    { counterparty: { type: "OWN_ACCOUNT" } },
    { direction: "credit", linked_account: "0001", account_id: "b" },
    { status: "PENDING" },
    { category: "TRANSFERS_OUT" },
    { direction: "credit", category: "REFUND" },
  );
  assert.equal(l.rows.length, 5);
  assert.equal(l.months["2026-04"].income, 101);
  assert.equal(l.months["2026-04"].spend, 101);
});
test("use supplied INR settlement, exclude missing FX, reject corrupt amounts", () => {
  const l = synthetic(
    { currency: "USD", fx: { inr_minor: 8801 } },
    { currency: "USD" },
  );
  assert.equal(l.months["2026-04"].spend, 8801);
  assert.ok(l.rows.some((t) => t.reason === "No INR rate"));
  for (const amount_minor of [-1, 0.1, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => synthetic({ amount_minor }));
});
test("legacy transfer and exact decimal paise without floating point", () => {
  const book = {};
  const legacy = {
    id: "l",
    account: "0001",
    amount: "0.29",
    txn_time: Date.parse(sample.occurred_at) / 1000,
    type: "DR",
    status: "POSTED",
  };
  merge(book, [legacy, { ...legacy, id: "t", linked_account: "0002" }]);
  const l = ledger(book, banks);
  assert.equal(l.months["2026-04"].spend, 29);
  assert.equal(l.rows[0].merchant, "Unknown merchant");
});
test("a correction can move months and cannot be rolled back by stale pages", () => {
  const newer = {
    ...sample,
    occurred_at: "2026-03-31T18:00:00Z",
    amount_minor: 321,
    updated_at: "2026-04-02T00:00:00Z",
  };
  for (const order of [
    [sample, newer],
    [newer, sample],
  ]) {
    const book = {};
    merge(book, order);
    const l = ledger(book, banks);
    assert.equal(l.months["2026-03"].spend, 321);
    assert.equal(l.months["2026-04"], undefined);
  }
});
test("failed delta pages never publish partial edits or advance the token", async () => {
  const state = {
    book: { $one: sample },
    accounts: banks,
    token: "saved",
    at: 1,
  };
  const before = JSON.stringify(state);
  const pages = [
    { items: banks },
    {
      items: [{ id: "one", deleted: true, updated_at: "2026-04-02T00:00:00Z" }],
      next_cursor: "again",
    },
  ];
  let writes = 0;
  await assert.rejects(
    sync(
      state,
      async () => {
        if (!pages.length) throw Error("offline");
        return pages.shift();
      },
      async () => {
        writes++;
      },
    ),
    /offline/,
  );
  assert.equal(JSON.stringify(state), before);
  assert.equal(writes, 0);
});
test("no-op refresh preserves the list and advances freshness", async () => {
  const state = {
    book: { $one: sample },
    accounts: banks,
    token: "saved",
    at: 1,
  };
  const pages = [
    { items: structuredClone(banks) },
    { items: [], next_cursor: null, sync_token: "next" },
  ];
  let result;
  await sync(
    state,
    async () => pages.shift(),
    async (s) => {
      result = s;
    },
  );
  assert.equal(result.book, state.book);
  assert.equal(result.accounts, state.accounts);
  assert.equal(result.token, "next");
  assert.ok(result.at > 1);
});

import { snapshot } from "../src/core/snapshot.ts";
test("snapshot uses the previous Indian calendar day across months and ignores transfers", () => {
  assert.equal(snapshot([]), null);
  const date = "2026-03-31T18:29:59Z";
  const s = snapshot(
    synthetic(
      {},
      { occurred_at: date },
      { occurred_at: date, status: "PENDING" },
      { occurred_at: date, direction: "credit" },
      { occurred_at: date, counterparty: { type: "OWN_ACCOUNT" } },
    ).rows,
  );
  assert.equal(s.previous, "2026-03-31");
  assert.equal(s.spent, 101);
  assert.equal(s.payments.length, 1);
});
test("repeat flags require matching date, account, amount and merchant and leave totals intact", () => {
  const data = synthetic(
    {},
    {},
    { account_id: "b" },
    { amount_minor: 102 },
    { merchant: "Other" },
    { occurred_at: "2026-04-02T06:00:00Z" },
  );
  assert.equal(snapshot(data.rows).repeats.length, 1);
  assert.equal(data.months["2026-04"].spend, 607);
});
