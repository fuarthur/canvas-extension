# Canvas Planning Calendar verification, December 11, 2026

The goal was to go from an assignment to a usable study schedule without editing Canvas. The offline demo covered **Today**, a saved plan, its calendar file and a later study record. The unpacked extension used simulated Canvas responses to check plan generation, persistence, calendar export and the timer alarm.

[Try the steps](demo-guide.md) · [See the interface](demo/today-desktop.png) · [Inspect individual timings](benchmark-2026-12-11.json)

## What ran

Four checks reproduced issues on the development baseline and passed after the fixes. They cover focus returning from details, preserving the workload day and unit, retrying a failed plan save, and selecting an empty day on a narrow screen. The repository retains the existing individual tests for calendar and reminder behavior.

| Check | Result |
| --- | --- |
| Node.js 22.23.5 on macOS arm64 | A clean installation passed 520 Node tests. npm reported a deprecation warning for the transitive development dependency `whatwg-encoding`. |
| Chromium 156.0.8078.4 | 32 Playwright tests passed. The installation test used a fresh extraction of the actual ZIP. |
| Offline file | With networking disabled, saved a plan, reloaded it and reset the selected sample. At 320 px, switched the toolbar and an unsaved draft to Chinese, saved, reloaded, changed scenarios, then switched back to English. The captioned walkthrough separately checked six exported calendar events. |
| Accessibility | [Playwright and axe](../e2e/accessibility.spec.js) checked 22 states at 1280 px in English with the light theme and the same 22 at 390 px in Chinese with the dark theme. Zero reported violations for the selected WCAG 2.0 and 2.1 A and AA tags. No page overflow beyond the one-pixel tolerance. |
| Keyboard | Checked the search overlay, focus return, calendar day and week navigation, chart selection, tabs and editing at narrow widths. Two tests check that the search button reads as `Find Ctrl K` and `Find ⌘ K` on their respective platforms. |
| Persistence | Checked stale versions, a failed save followed by a retry, concurrent tabs, saved study records, undo, local completion and a timer surviving reload. |
| Build | Two builds produced byte-identical ZIPs. All 13 extracted files match the runtime files in `dist`. The package includes only runtime files, excluding prior builds. |
| Scope | The version remains 0.3.9. Host access stays on `https://canvas.illinois.edu/*`. Permissions remain `storage`, `alarms` and `notifications`. The lockfile pins the transitive development dependency `ws` to 8.23.1. `npm audit` reported zero known issues on this run. |

[The installed extension test](../e2e/extension.spec.js) uses an isolated Chromium profile, routes requests to fixtures, verifies a saved plan after reload, reads back the download and checks that enabling and ending a timer creates and removes a Chrome alarm. I also introduced a conflicting seminar after the plan was saved. The previous package did not flag it in the month view. The revised test checks the date's accessible name, opens the meeting and returns to the conflicting block, then checks that export is unavailable. [Month tests](../test/month-view.test.js) cover meetings that only touch either endpoint, recorded study time, zero-duration events and a separate meeting that consumes the daily budget. The demo and the installed extension use different storage adapters.

For a second calendar-file check, I ran ical.js 2.2.1 in a temporary directory with no change to project dependencies. I opened the Chinese demo offline in a Tokyo browser time zone and exported the six-block plan. The parser found six unique event IDs. All six titles, calendar sequence numbers and start and end instants matched the saved plan. A separate long Chinese title with emoji, punctuation and a line break survived parsing. A block from 01:15 CDT to 01:45 CST on November 1, 2026 imported as 90 elapsed minutes. This was a file parser check. It did not add anything to a real calendar.

ZIP SHA-256 is `dca054db42a5d06b9d386e147f5addb737deb06e0b8ed5dfb07ef25ce232d83c`.

## Time from Generate to preview

These are local synthetic measurements on an Apple M1 Pro from development builds, before preparing the Git commits. All values are milliseconds. Cells give the median followed by the minimum and maximum. The browser interval starts at the Generate click and ends after preview layout and two animation frames. It includes communication with the extension worker. The Node measurement isolates the scheduling call. The two measurements use different fixtures and should not be subtracted from each other.

| Assignments | Browser before | Browser after | Solver before | Solver after |
| ---: | ---: | ---: | ---: | ---: |
| 20 | 47.9 (30.7–63.8) | 47.4 (46.8–47.9) | 5.49 (4.08–6.33) | 4.18 (3.87–5.56) |
| 60 | 111.0 (97.7–149.1) | 47.9 (47.3–48.5) | 24.36 (21.91–25.74) | 11.35 (10.43–11.91) |
| 200 | 1602.9 (1435.5–3430.1) | 80.9 (80.6–82.5) | 175.79 (166.17–183.77) | 39.38 (35.13–52.79) |

- Every version and size received a warmup and seven timed runs. The order alternated. The before build came from the working copy saved at the start, including local edits. The [raw file](benchmark-2026-12-11.json) identifies both scheduler sources by SHA-256.
- The fixture uses a 28-day plan, 30-minute assignments, staggered deadlines, a daily limit of 480 minutes and 15-minute gaps. The browser starts on December 11 in Chicago with no available time that day. The Node fixture starts November 5. The browser does not contact a real Canvas server.
- The [benchmark](../scripts/benchmark.mjs) checks every Node result and compares placements. Each browser preview must appear, then the final saved schedule on each side is read back, checked against constraints and compared by task and instant. The final paired run completed at every size. An earlier diagnostic attempt timed out waiting 12 seconds for a preview. It did not identify the version or size, produced no paired sample and is excluded from the table. The current harness identifies the version, size and run on failure.
- There is no clear difference for 20 tasks. The larger cases benefited from scoring moves before rebuilding candidates, reusing interval information and reducing worker delays between search steps. The old 200-task browser measurements vary widely. Live network response, cold startup, and other hardware may produce different results.

### Second run after the calendar and toolbar changes

I repeated the same comparison after the month conflict and toolbar changes. [The second set of samples](benchmark-2026-12-11-confirmation.json) uses the same scheduler hashes, machine and seven-run protocol. It shows why a single speedup multiplier would be misleading. The old extension's 200-task median varied from 1.60 to 3.95 seconds between the two runs. The revised medians were 80.9 and 80.8 milliseconds.

| Assignments | Browser before | Browser after | Solver before | Solver after |
| ---: | ---: | ---: | ---: | ---: |
| 20 | 49.0 (32.2–64.8) | 47.7 (31.3–49.1) | 4.60 (4.17–6.62) | 4.24 (3.65–5.34) |
| 60 | 131.1 (114.3–132.4) | 48.0 (47.9–48.3) | 24.02 (23.18–25.03) | 11.14 (9.97–11.90) |
| 200 | 3953.6 (3542.9–4885.8) | 80.8 (65.4–82.3) | 164.35 (163.51–165.53) | 35.92 (34.90–47.82) |

## Did the scheduler change its answers?

[Replay](../scripts/replay-scheduler.mjs) now checks 240 distinct inputs. It takes 60 combinations of dates, time zones, daily limits, effort and split permissions, each with or without a meeting and with either a 0-minute or 15-minute break. It rejects duplicate inputs. The original and new versions each returned **82 complete and 158 partial** schedules. Serialized input hashes, outputs and progress digests matched byte for byte. The full file's SHA-256 was `f1950f36ae55d73cce38b4d377e99aca092d84cebd6b05f8631cc2e5e7903fa2`. The same comparison passed on the pre-extraction solver snapshot. The current build reproduced the digest on Node 22 and 24.

An earlier 120-run loop repeated its 60 inputs twice. The numbers above replace that result. CI now runs the duplicate check as well. Replay uses a fixed clock and does not test the time budget. New features such as study records have their own tests. A match here does not prove the search is optimal.

## Repeat locally

Use Node 22.12 or later with npm, zip, unzip and Playwright Chromium. Run these commands from the project root.

```sh
npm ci
npx playwright install chromium
TZ=America/Chicago npm test
TZ=Asia/Shanghai npm test
npm run package
unzip -t artifacts/Canvas-Planning-Calendar.zip
extracted=$(mktemp -d)
unzip -q artifacts/Canvas-Planning-Calendar.zip -d "$extracted"
CANVAS_EXTENSION_DIR="$extracted" npx playwright test
npm run benchmark
node scripts/replay-scheduler.mjs .
npm run screenshots
```

For a paired comparison, point `BEFORE` to a separate copy of the earlier source with its own dependencies and built `dist`. A clean checkout of the earlier commit omits the pre-existing local changes. The browser fixture uses the current Chicago date. Store new results separately.

```sh
comparison=$(mktemp -d)
node scripts/benchmark.mjs --baseline="$BEFORE" --browser --output="$comparison/timings.json"
node scripts/replay-scheduler.mjs "$BEFORE" "$comparison/before.json"
node scripts/replay-scheduler.mjs . "$comparison/after.json"
cmp "$comparison/before.json" "$comparison/after.json"
```

## Limits

The tests used simulated courses in isolated browser profiles. They did not exercise an authenticated campus account, live submissions, physical phones, screen readers or operating-system notification delivery. Automated accessibility checks cannot certify the entire interface. The measurements exclude live network latency and browser startup time.
