# Track · Android transaction history

Track is an Expo SDK 54 app for a single mock ledger. It groups payments by India time, distinguishes account movements from spending, and works from a local SQLite snapshot.

[Run](#run) · [Decision log](#decision-log) · [Data findings](#what-the-data-made-you-decide) · [PR review](#pr-review) · [AI disclosure](#ai-disclosure) · [Unfinished list](#unfinished-list)

## Project structure

`index.js` registers the Expo app. Start at [src/app.tsx](src/app.tsx) for fonts, saved preferences and theme providers. The [Track screen](src/screens/Track/index.tsx) owns month selection, search, filters and sheet navigation.

| Path | Responsibility |
| --- | --- |
| `src/screens/Track/components/` | Spending chart, payment rows and receipt |
| `src/components/` | Shared buttons, animation and reduced-motion support |
| `src/config/` | Default API address |
| `src/core/` | Ledger calculations, pagination, retries and sync |
| `src/store/` | React state, SQLite persistence and reconnect handling |
| `src/theme/` | Light and dark palettes and styles |
| `src/types/` and `src/utils/` | Transaction data types and date labels |
| `scripts/` | Local server and Expo launcher |
| `tests/` | Ledger and sync regression suite |

## Run

Use Node 24, npm and Git. From this directory run `npm ci && npm start` in a shell supporting &&. The launcher clones [the mock API](https://github.com/simplify-money/track-api-mock) into mock/ if missing, starts it on port 4010 and launches Metro. Press a with an Android emulator open or scan the QR on the same Wi-Fi using [Expo Go for SDK 54](https://expo.dev/go?sdkVersion=54&platform=android&device=true). A newer Expo Go may reject SDK 54.

For an installed APK run `node mock/server.js`. The emulator defaults to http://10.0.2.2:4010. On a phone, tap the sliders icon and enter http://YOUR_COMPUTER_IP:4010 without /v1. Use a trusted private network. Cleartext HTTP and unencrypted storage are for synthetic data only. The API can also be set with EXPO_PUBLIC_API_URL before bundling.

Use FIXTURES with an absolute path when starting the server to run a different dataset. Use a fresh endpoint or clear the demo app’s local data between unrelated fixture sets. The mock issues tokens based on record counts, so two different datasets can share a token.

## Verify

Run `npm test` after the mock is present. For a live run against a fresh default server use `$env:LIVE='http://127.0.0.1:4010/v1'; npm test` in PowerShell. The test drains the ledger twice and compares count and every month to the selected checkpoint. The runtime never reads fixture files. Run `npx tsc --noEmit` for static checks.

On the supplied fixture, look for 4,686 transactions under Connection. October 2026 should show ₹1,09,784.98 spent and ₹2,45,135.00 earned. Tap Earned to see contributing credits. Search across all months for a merchant and open a result.

## Decision log

1. **Expo SDK 54.** Expo SQLite and Expo Go let me test persistence on Android early. The cost showed up immediately when the emulator’s newer Expo Go rejected the bundle. The setup links to the compatible client.
2. **One month at a time.** A picker lets someone jump straight to last October. The tradeoff is that scrolling stops at a month boundary. Search spans the entire loaded history.
3. **One source for the list and totals.** The monthly summary disagreed with the ledger. Computing both from the same records lets someone tap Spent or Earned and inspect the contributing payments.
4. **Show partial results.** Waiting for every page left the user staring at a loader. Track shows saved pages during first sync and labels the numbers partial until the changes feed completes.
5. **Keep the raw payment.** A common model makes search and filtering consistent. Retaining the source fields lets the receipt show details such as the original currency and linked account.
6. **Search on the device.** Merchant names are normalized once per ledger build. Filtering locally keeps search available offline. A larger history would justify a database index.
7. **Save the cursor with the rows.** A single SQLite value per endpoint keeps the snapshot and resume position together. Rewriting the JSON costs more as the ledger grows.
8. **Stage corrections before publishing.** During refresh the user keeps the previous snapshot. The final changes page commits the replacement and token together. A 410 triggers a separate full rebuild.
9. **Share one refresh.** Foreground, reconnect and manual refresh join the same operation. This prevents an older response from overwriting a newer one. A killed changes pass restarts from the last committed token.

## What the data made you decide

These observations come from the [supplied fixtures](https://github.com/Simplify-Money/track-api-mock/tree/eeda1c9912ea05e2ced73a62e5195959f3c79358/fixtures). The counts describe this dataset only.

| What surfaced | How Track handles it | Next improvement |
| --- | --- | --- |
| 2,281 of 4,675 base rows use epoch seconds, decimal strings and account suffixes. | Parse digits directly into paise and normalize both formats in [ledger.ts](src/core/ledger.ts). Resolve an account only when the suffix matches uniquely. | Ask for stable account IDs on older rows. |
| Uber India charged ₹1,296.44 at 23:25 UTC on 30 September. | The transaction belongs to 1 October at 04:55 IST. Group by occurrence in India, independent of phone timezone. | Exercise month boundaries on devices in several timezones. |
| The summary starts in September 2025. The settled checkpoint starts in October. | Recompute totals after applying changes. Use the checkpoint only in tests. | Compare the server’s cutoff and inclusion rules with the backend team. |
| Card repayments can appear on both accounts. Refunds also arrive as credits. | Keep both own-transfer legs visible and exclude both from totals. External transfers remain eligible. Posted refunds count toward Earned to reconcile the checkpoint. | Split refunds from other credits in the breakdown. |
| 15 base rows use USD. A USD 10.00 Notion payment settled at ₹866.61. | Use `fx.inr_minor` for INR totals and show the original amount on the receipt. Exclude missing conversions. | Surface a separate count of unpriced payments. |
| Pages overlap. The 50 changes cover 48 IDs and include seven deletions. | Merge by ID and update time, retaining deletion markers. Equal-looking purchases with different IDs survive. | Define a server retention window for safely retiring deletion markers. |
| The mock delays pages and returns 500, 429 and 503 responses. | Retry with bounded backoff and honor `Retry-After`. Keep the last successful sync time visible. | Add randomized retry delays for many simultaneous clients. |

## PR review

**PR #412 · Track: load transactions from the new API · Request changes**

This is a simulated review. Both files arrived in the [initial assignment commit](https://github.com/Simplify-Money/track-api-mock/commit/eeda1c9912ea05e2ced73a62e5195959f3c79358). The [hook header](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L1-L2) describes the previous approval. There is no public merge PR for this exercise.

1. **Block · [Mixed schemas](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L54-L60).** The first legacy row has no `occurred_at`. Calling `slice` on it crashes grouping. Normalize both formats before state updates and test a page containing both.
2. **Block · [Failure handling](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L30-L39).** A 500 resolves through `fetch` and a network rejection clears all rows. Check status and response shape, preserve the last good snapshot on disk and clear the error after a successful retry.
3. **Block · [Duplicate payments](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L29-L33).** The server repeats the boundary row. Two overlapping pages of 100 should produce 199 distinct payments. Upsert by ID instead of appending arrays.
4. **Block · [Refresh correctness](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L43-L51).** Resetting to page one drops older history and misses corrections and deletions. Drain the changes feed and save its final token with the updated ledger. Test stale replay after deletion.
5. **Block · [Accounting rules](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L62-L66).** Summing every debit counts pending charges and transfers to the user’s own accounts. Exclude both transfer legs, separate posted spend and earnings, and reconcile every month.
6. **Block · [Currency and precision](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/TrackScreen.tsx#L7-L17).** The formatter would display the USD 10.00 payment as ₹10.00. Use its supplied INR settlement, sum integer paise and apply Indian grouping at display time.
7. **Block · [India month boundary](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L54-L60).** Slicing UTC strings places the Uber example in September. Generate the month key and label in IST and cover the boundary in a test.
8. **Block · [Racing requests](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L26-L49).** Two end events can reuse a cursor while refresh is pending. A delayed response can replace refreshed data with captured state. Serialize writes and test reversed completion order.
9. **Block · [Incomplete totals](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/TrackScreen.tsx#L22-L42).** The first page presents a final-looking monthly number while more pages are outstanding. Mark partial coverage until reconciliation finishes.
10. **Non-blocking · [List rendering](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/TrackScreen.tsx#L22-L38).** Index keys shift on insertion and loading changes rebuild every group. Use stable typed keys and memoize derived rows. Profile a full-history scroll before tuning further.

## AI disclosure

OpenAI Codex analyzed the recording and mock API, generated and edited the React Native code, wrote tests, drafted this review and README, and automated emulator checks and recording. The available source recording showed an unlinked account. The populated ledger was designed from the assignment and mock data.

One reproducible AI mistake was the emulator launch command. The first version failed because Expo rejected the combination of two host options.

```powershell
npm start -- --localhost --offline
```

The corrected PowerShell version ran successfully. It keeps localhost as the host selection and sets offline dependency checks through the environment.

```powershell
$env:EXPO_OFFLINE = '1'
npm start -- --localhost
```

This setting affects Expo CLI. Testing the ledger offline required disconnecting the mock API separately.

## Unfinished list

- Verify a standalone APK cold start in airplane mode without Metro. The emulator test used Expo Go with the bundle available over ADB.
- Measure a release build on a physical mid-range Android phone and complete a TalkBack-only walkthrough.
- Replace full-snapshot writes with indexed rows and transactional staging before scaling to much larger histories. Sync currently runs in the foreground.
- Validate the original linked-account flow and collect independent referral feedback. The supplied recording only showed the unlinked experience.
- Balances, portfolio holdings and real SIP orders are outside the mock API. The profile and milestone are illustrative.

## Appearance

Tap the sun or moon beside the connection settings to switch themes. Track starts in dark mode and remembers the choice locally across restarts and server changes.

## Acceptance checks

The live run passed all 15 tests with the default failure schedule. The local suite has 14 tests. It checks distinct IDs despite identical purchases, overlapping pages, the full checkpoint, exact decimal conversion, Indian grouping, IST midnight, both own-account legs, pending and foreign payments, stale updates, deletions, interrupted pages, expired tokens, refresh races and empty deltas. The supplied checkpoint matched all 4,686 records by count and all 13 months by spending and income. The checkpoint cannot independently prove row identities.

On the Pixel 4a emulator I removed the adb reverse route to port 4010, refreshed, force-stopped Expo Go, then opened the project again. The saved October totals and payments remained visible. Restoring the route and tapping Retry advanced the sync time. Metro stayed available on 8081. A standalone airplane-mode restart remains to be checked.

### Scroll sample

Pixel 4a emulator, Expo Go 54, development bundle. With the full ledger loaded, I opened empty merchant search to expose the entire list and dismissed the keyboard. I reset Android gfxinfo for host.exp.exponent, ran three consecutive adb shell input swipe 530 1890 530 460 220 gestures, waited two seconds and read dumpsys gfxinfo host.exp.exponent.

| Configuration | Janky frames | Median | 95th percentile |
| --- | --- | --- | --- |
| Original list defaults | 9/106 (8.49%) | 27 ms | 34 ms |
| Six rows per batch, 24 ms batching period | 4/109 (3.67%) | 24 ms | 32 ms |

These are single samples from the Expo Go process. The second version also reuses normalized rows after an unchanged refresh. This experiment does not isolate causality or establish consistent 60 fps. A release build on a physical mid-range Android and a full-year fling remain unmeasured.
Track bundles Manrope locally. Tap or drag across the daily chart for a date and amount, then tap the selected day to return to the peak. The chart also supports accessibility increment and decrement actions. Native animations respect reduced motion. Selection haptics depend on device support. The scroll sample above predates these visual changes.

## Track overview

Open details, View all and the Track tab open the full ledger. Tap PS for appearance and connection settings. The spending card shows the previous calendar day in IST relative to the newest payment in the feed. Leaks flags additional posted debits matching the same account, merchant, date, original amount and currency this month. These are candidates for review and still count toward spending. The mock has no balance, holdings or goal data. The SIP example and profile are illustrative and no orders are placed.
