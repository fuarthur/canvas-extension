# Canvas Planning Calendar

Plan a study day from your Illinois Canvas calendar. **Today** finds a time for the next assignment, shows what else is happening, and explains how much time is left. Lock a slot, generate the rest of the week, and export the study blocks you want to keep.

[中文使用说明](docs/usage-zh.md) · [Two-minute walkthrough](docs/demo-guide.md) · [Scheduling rules](docs/scheduling.md) · [Verification](docs/verification-2026-12-11.md)

![Today suggests 45 minutes of reading before a 10 am meeting, with upcoming deadlines alongside](docs/demo/today-desktop.png)

## Try it without Canvas

If you have the built files, open **`artifacts/Canvas-Planning-Calendar-Demo.html`** in Chrome. It runs offline. The demo uses fictional courses, the same planning interface and scheduler, and separate local storage. It never sends system notifications. Use **中文** on the demo toolbar to switch the entire interface to Chinese.

To build from source, use Node.js 22.12 or later and npm.

```sh
npm ci
npm run build
```

You can also run `npm run demo` and open [the local demo](http://127.0.0.1:4173/). The server accepts loopback requests for one hour. Stop it with Ctrl+C or choose another port with `node scripts/preview.mjs --port=4175 --timeout=3600`.

1. Start with **A manageable study week** at 08:00 on November 5. Today suggests **Reading reflection** at 09:00–09:45. The studio meeting starts at 10:00.
2. Choose **Add to plan**. The draft keeps that time locked. Choose **Generate** and inspect each proposed time and any missing minutes.
3. Choose **Accept generated plan** and **Save**. Download **Export .ics** or select the block in **Calendar** to open its week.
4. Set **Demo tools → Chicago time** to 10:00. In **Planner**, record the reading block and save. Reading stays on the task list until you finish the assignment.
5. Switch to **Too much work, too little time** and generate a preview to see which assignments need more time. Each scenario keeps its own data. **Reset demo** clears only the selected sample.

## Install the extension

1. Open `chrome://extensions` in Chrome. Enable **Developer mode**, choose **Load unpacked**, and select `dist/`. If you received the ZIP, extract it first and choose the folder containing `manifest.json`.
2. Sign into [Illinois Canvas](https://canvas.illinois.edu/calendar) and reload the calendar. Click **Planning** next to the native calendar controls or use the toolbar icon. From another page, the icon opens the Illinois calendar.
3. Open **Settings** to choose calendars, working hours, language and theme. The extension uses your Canvas account time zone even if your computer uses another one.

**Local edits stay on this device.** Marking work done, recording study time, running a timer and saving a plan leave Canvas submissions, grades and deadlines unchanged. A Canvas completion is read-only. You can undo a local completion.

## What you can do

| View | Useful actions |
| --- | --- |
| Today | Preview a different assignment, compare the suggestion with meetings and saved work, start a focus timer, or undo a local completion. |
| Calendar | Switch between deadlines and date ranges. Select a day to see its tasks. The small clock marks saved study time. A warning flags a meeting conflict or an exceeded daily limit. Arrow keys move by day or week. |
| Task list | Search, filter and group tasks. Edit estimates or personal finish targets in bulk. **Select all** includes all matches, including rows beyond the first 60. |
| Planner | Preview available capacity, drag blocks or use the keyboard editor, reserve breaks and days off, log past blocks, and compare two to four saved plans. Narrow screens open an editable agenda. |
| Workload | Inspect the busiest day, change between task counts and hours, or filter by course. Shared tasks count once. |
| Settings | Choose English or 简体中文, customize appearance, change the loading range, manage estimates and enable optional deadline reminders. |

Press **⌘K**, **Ctrl+K**, or **/** outside a text field to search loaded tasks and course names from any view. Use the arrow keys and Enter to open a result. Escape closes the current overlay first.

![Saved plan with a locked morning block, study times, and a fixed calendar event](docs/demo/planner-desktop.png)

## What the planner checks

A task estimate comes from a manual value, the first matching rule, or the default of 60 minutes. Generating a plan considers the real deadline, release time, local start date, working windows, capacity, events, locked blocks, study records and breaks. Personal targets help sort tasks. The original deadline still governs scheduling.

- Each plan covers 1–180 days. It has one working window per day, with an optional override. A zero-minute budget makes a rest day. The default break is 15 minutes.
- The scheduler first tries continuous blocks. A task may split only with explicit permission and an estimate above the configured threshold. With no break it can reallocate minutes using maximum flow. With breaks it reserves actual gaps between blocks.
- The search uses at most 2,000 states per pass and a cooperative five-second budget. The result can be partial. The preview reports missing time by task. The method cannot guarantee a global optimum.
- Regeneration keeps recorded, locked and completed work. A study record applies to a whole elapsed block in that plan. It reduces remaining planned time and never completes the assignment. Whole-task completion applies across plans.
- A preview changes the draft only after acceptance. Save checks the revision. Changes in another tab, task data or calendar coverage require review. Refresh stale data before relying on suggested times.
- Export includes eligible remaining study blocks from a saved, checked plan. The file is a snapshot. It does not update automatically. A downloaded file contains assignment titles and times.

See [the scheduling notes](docs/scheduling.md) for the algorithm, handling of daylight saving time and examples of constraints.

## Privacy and permissions

| Access | Purpose |
| --- | --- |
| `https://canvas.illinois.edu/*` | Read the signed-in user's selected calendars, display the planner, and optionally apply a theme to supported Canvas pages. |
| `storage` | Keep settings, calendar snapshots, estimates, progress, timers and plan revisions on this device, scoped to the Canvas account. |
| `alarms` and `notifications` | Run optional deadline reminders and an optional end-of-focus notice. Both start off. A focus notice contains no assignment details. |

The extension uses no external backend or hosted AI service. The demo keeps fictional data in browser storage. The extension reads dated records from selected calendars in the loaded range. Canvas can omit undated assignments. Review import warnings, inaccessible calendars and changed dates before generating.

## Build and verify

```sh
npm test
node scripts/replay-recorded-time.mjs
npx playwright install chromium
npm run test:e2e
npm run benchmark
npm run screenshots
npm run package
```

The [recorded-time check](scripts/replay-recorded-time.mjs) tries 2,160 synthetic placements across three time zones. It counts completed study time, releases unused reservations and checks that every suggestion fits the remaining daily limit. The [previous version](https://github.com/fuarthur/canvas-extension/commit/9f40e2d09621a47a92413c5529ded5ece9cb33d0) offered 228 invalid placements. The updated editor accepts all 822 valid placements and rejects the rest.

`npm run package` uses `zip` and `unzip` to build and verify `artifacts/Canvas-Planning-Calendar.zip`. The test suite can load a specific extracted build with `CANVAS_EXTENSION_DIR=/path/to/extracted npx playwright test e2e/extension.spec.js`. CI exercises the extracted package and offline file. For the optional Chinese video walkthrough, run `npm run walkthrough` with FFmpeg and ffprobe available.

The [verification record](docs/verification-2026-12-11.md) lists the test results, [local measurements](docs/benchmark-2026-12-11.json), and reproduction steps. Browser tests use simulated Canvas responses with an unpacked Manifest V3 extension. Authenticated courses, operating-system notification delivery, physical mobile devices and screen-reader behavior still need live checks.

## Code map

| Area | Entry points |
| --- | --- |
| Canvas and account boundaries | `src/content.js`, `src/canvas-api.js`, `src/model.js`, `src/storage.js` |
| Today and time tracking | `src/today.js`, `src/focus.js`, `src/focus-alerts.js`, `src/block-progress.js` |
| Scheduling and persistence | `src/availability.js`, `src/scheduler.js`, `src/split-flow.js`, `src/plan-validation.js`, `src/plan-service.js` |
| Interface and export | `src/view.js`, `src/quick-find.js`, `src/month-view.js`, `src/planner-view.js`, `src/study-blocks.js`, `src/ical.js` |
| Demo and repeatable checks | `demo/`, `scripts/`, `test/`, `e2e/` |

The extension uses native DOM controls inside a shadow root and esbuild bundles. See the [code tour](docs/code-tour.md) and [earlier work log](docs/portfolio-progress.md).
