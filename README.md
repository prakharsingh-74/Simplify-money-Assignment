# Track

Track shows monthly spending and earnings across bank accounts and cards, with offline merchant search and payment receipts.

## Contents

- [Run](#run)
- [Verify](#verify)
- [Decision log](#decision-log)
- [What the data made you decide](#what-the-data-made-you-decide)
- [PR review](#pr-review)
- [AI disclosure](#ai-disclosure)
- [Unfinished list](#unfinished-list)
- [Demo Video](#demo-video)

## Run

With Node 24, npm and Git installed, run this from the project root.

```sh
npm ci && npm start
```

The launcher clones the [mock API](https://github.com/Simplify-Money/track-api-mock), starts it on port 4010 and opens Metro.

- **Emulator** — Press `a` to open the app in [Expo Go for SDK 54](https://expo.dev/go?sdkVersion=54&platform=android&device=true).
- **Phone** — Join the same Wi-Fi network and scan the Expo QR code.
- **Installed APK** — Run `node mock/server.js` from the project root once the mock is present.
- **Connection** — Tap **PS → Connection and sync** and enter `http://YOUR_COMPUTER_IP:4010` on a phone or `http://10.0.2.2:4010` on the emulator.
- **Other datasets** — Set `FIXTURES` to an absolute folder path and use a fresh endpoint because equal-sized datasets can share sync tokens.

Use synthetic data only. The demo uses HTTP and stores an unencrypted SQLite snapshot.

## Verify

Open **Track → Open details**, select October 2026 and compare the totals with `mock/fixtures/checkpoint.json`.

| Supplied history | October spent | October earned |
| --- | --- | --- |
| 4,686 payments across 13 months | ₹1,09,784.98 | ₹2,45,135.00 |

- **Local** — Run `npm test` for 14 tests and `npx tsc --noEmit` for type checks.
- **Live** — With a fresh mock running, use `$env:LIVE='http://127.0.0.1:4010/v1'; npm test` in PowerShell. All 15 tests passed.
- **Offline** — The standalone APK reopened on a Pixel 4a emulator with Metro and the API stopped and retained October’s totals.
- **Scrolling** — Android `gfxinfo` reported 9/106 janky frames before list tuning and 4/109 after, using one three-swipe emulator run per version.

## Decision log

1. Expo SDK 54 let me test SQLite persistence early, though Expo Go requires a matching version.
2. A month picker makes distant months easy to reach at the cost of continuous scrolling across months.
3. I calculate totals from the displayed ledger because the server summary disagreed with the checkpoint.
4. Partial totals let users browse while the remaining pages load.
5. I keep original payment fields so receipts can show foreign amounts and linked accounts.
6. Local merchant search works offline without sending queries to the server.
7. Saving each page with its cursor lets an interrupted first sync resume safely.
8. Refresh keeps the previous snapshot visible until all changes arrive, even during a rebuild after HTTP 410.
9. Manual refresh, reconnect and foreground events share one request sequence to prevent stale writes.

## What the data made you decide

| Observation | Decision | With more time |
| --- | --- | --- |
| 2,281 older rows use decimal strings and epoch seconds. | Normalize both formats and parse exact paise. | Request stable account IDs for older rows. |
| A ₹1,296.44 Uber charge at 23:25 UTC on 30 September falls on 1 October in India. | Group by occurrence in IST. | Test on phones in other timezones. |
| Card repayments and refunds look like income. | Exclude own transfers and count posted refunds as credits. | Show refunds separately. |
| A USD 10 payment settled at ₹866.61. | Use the INR settlement and exclude missing rates. | Show a missing-rate count. |
| The 50 changes cover 48 IDs and include seven deletions. | Keep the latest version and retain deletion markers. | Agree on a safe retention period. |
| Similar purchases can have different IDs. | Flag possible repeats without removing them from spend. | Let users dismiss intentional repeats. |
| The server returns 429, 500 and 503 errors. | Limit retries and honor Retry-After. | Randomize retry delays across devices. |

## PR review

**Request changes on simulated PR #412.** The [initial commit](https://github.com/Simplify-Money/track-api-mock/commit/eeda1c9912ea05e2ced73a62e5195959f3c79358) contains both review files.

1. **Block** · [Mixed schemas](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L54-L60) — Normalize both formats before grouping because legacy rows lack `occurred_at` and crash `slice()`.
2. **Block** · [Failure handling](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L30-L39) — Check HTTP status and keep cached rows visible when a request fails.
3. **Block** · [Duplicate payments](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L29-L33) — Merge by ID because two pages of 100 share one row and should yield 199 payments.
4. **Block** · [Refresh correctness](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L43-L51) — Apply every change and deletion before saving the token or older payments can stay stale.
5. **Block** · [Accounting rules](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L62-L66) — Count posted debits and credits separately and exclude both sides of own transfers.
6. **Block** · [Currency and precision](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/TrackScreen.tsx#L7-L17) — Use the supplied INR settlement and integer paise so USD 10 never displays as ₹10.
7. **Block** · [India month boundary](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L54-L60) — Group by IST because a late September payment in UTC can belong to October in India.
8. **Block** · [Racing requests](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/useTransactions.ts#L26-L49) — Serialize refresh and pagination so a late response cannot overwrite newer data.
9. **Block** · [Incomplete totals](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/TrackScreen.tsx#L22-L42) — Label partial totals until sync finishes so the first page cannot pass for a full month.
10. **Non-blocking** · [List rendering](https://github.com/Simplify-Money/track-api-mock/blob/eeda1c9912ea05e2ced73a62e5195959f3c79358/review/TrackScreen.tsx#L22-L38) — Use stable IDs and reuse unchanged rows to avoid unnecessary rendering when items move.

## AI disclosure

I used Antigravity to write tests, draft the review and README.

- **Failed suggestion** — `npm start -- --localhost --offline` failed because Expo rejected the two flags together.
- **Working correction** — `$env:EXPO_OFFLINE='1'; npm start -- --localhost` kept localhost and disabled Expo dependency checks in PowerShell.

## Unfinished list

- Test release performance, airplane-mode startup and TalkBack on a physical Android phone.
- Replace full-snapshot writes with indexed storage for larger histories and add background sync.
- Validate the original linked-account experience and collect independent referral feedback.
- The mock provides no balances, holdings or investment orders, so the milestone is illustrative.

## Demo Video
https://github.com/user-attachments/assets/f5e9cc33-5c14-41f2-a96d-5dbd4df1df9f
