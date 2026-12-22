# Track · Android transaction history

Track is an Expo SDK 54 app for a single mock ledger. It groups payments by India time, distinguishes account movements from spending, and works from a local SQLite snapshot.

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

## Decisions and data findings

1. I chose Expo for the SQLite integration and emulator iteration. The tradeoff is a matching Expo Go version. A standalone APK removes Metro from the offline startup path.
2. I kept the recording’s gold actions and navy background. The unlinked screen showed a blurred balance without a linked account. Track shows a loading state until there is a real payment and labels incomplete figures.
3. I used one month at a time with a month picker and a continuation action. This keeps navigation short even when the year has thousands of rows. It gives up continuous cross-month flinging.
4. The API example fits only 2,394 of 4,675 base records. The other 2,281 use seconds, account suffixes and decimal strings. Parsing the fractional digits directly avoids floating-point conversion. I would ask for stable account IDs on all rows.
5. The backend summary includes September 2025. The checkpoint starts in October. I group by occurrence in IST and compute from rows, so the device timezone cannot change the month.
6. Some card payments look like income. I exclude explicit own-account and linked movements on both sides and keep external transfers. Posted refunds contribute to Earned because that reconciles all months. A future product could show refunds separately.
7. USD rows carry an INR amount. I use it and keep the original currency in details. Missing rates go to Excluded until a price is available.
8. A full page overlaps the next by one record. Changes include seven tombstones and repeated IDs. I key by ID, keep the latest update and retain deletion markers so stale writes cannot resurrect payments.
9. I chose a single SQLite key per endpoint for atomic snapshot and cursor writes. First sync saves each page. Refresh stages changes in memory and commits the final token with the data. A 410 rebuilds separately. This rewrites the full JSON and is sized for this fixture. Larger histories need indexed row storage and a transactional staging table.
10. Foreground, reconnect and user refresh share one in-flight operation. I chose restartable foreground sync over scheduled background work. A killed changes pass restarts at the previous committed token. Retrying 429 and 503 honors Retry-After.

## AI disclosure and limits

OpenAI Codex analyzed the recording and mock, wrote the PRD, UI, sync, review, tests and this documentation. The candidate still needs to review these choices. One concrete correction was the initial AI proposal of a warm-white dashboard. The supplied video showed dark navy panels with yellow actions. The implementation uses #061620 and #FFCA48 to preserve continuity. Another failed attempt was launching Expo with both --offline and --localhost. The CLI rejected that combination. EXPO_OFFLINE=1 with --localhost worked.

The source recording only showed an unlinked account. Real bank-linked behavior, independent friend feedback, physical-device performance, TalkBack and the submission video remain unverified. The app has no live banking integration.

## Appearance

Tap the sun or moon beside the connection settings to switch themes. Track starts in dark mode and remembers the choice locally across restarts and server changes.

## Acceptance checks

The live run passed all 13 tests with the default failure schedule. The local suite has 12 tests. It checks distinct IDs despite identical purchases, overlapping pages, the full checkpoint, exact decimal conversion, Indian grouping, IST midnight, both own-account legs, pending and foreign payments, stale updates, deletions, interrupted pages, expired tokens, refresh races and empty deltas. The supplied checkpoint matched all 4,686 records by count and all 13 months by spending and income. The checkpoint cannot independently prove row identities.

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
