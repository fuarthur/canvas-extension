# Show a study day in two minutes

Open `artifacts/Canvas-Planning-Calendar-Demo.html` in Chrome. From a source checkout, run `npm ci` and `npm run demo`, then open [the local demo](http://127.0.0.1:4173/). Keep **A manageable study week** selected. Choose **中文** on the toolbar for the Chinese version. You can switch back with **English** without losing your draft. If you used this sample before, choose **Demo tools → Reset demo** to clear only this fictional scenario. Set the Chicago clock to 08:00 on November 5, 2026.

## Walkthrough

| Time | On screen | Suggested narration |
| --- | --- | --- |
| 0:00 | On **Today**, point to Reading reflection and Studio meeting. | “My reading takes 45 minutes. I can finish it from 9 to 9:45, take a break, and still make my 10 o’clock meeting. Both fit within today’s three hours. I have an hour and 15 minutes left.” |
| 0:16 | Select **Start focus**, start the timer, pause it and minimize it. | “I can leave the clock at the top while I check the rest of my week. The timer never marks homework complete.” |
| 0:30 | Choose **Add to plan**, then **Generate**. Compare the draft with the preview. | “I want to keep this time. The lock protects it while the planner finds room for the other assignments.” |
| 0:48 | Choose **Accept generated plan**, **Save**, then **Export .ics**. | “I review the result before saving. I can import these six study blocks into another calendar. This is a one-time copy.” |
| 1:03 | Open **Calendar**. Select the morning study time on November 5. | “The little clock tells me I already set aside study time. One click brings me back to that block.” |
| 1:16 | Choose **Demo tools** and set the Chicago clock to 10:00. Select **I studied this block** for Reading reflection and **Save**. | “I studied for those 45 minutes. The plan remembers that work. I can still see the assignment until I mark it done or submit it in Canvas.” |
| 1:34 | Press **/** outside a text field. Type `Systems`, press Enter to open details, then Escape. | “I can look up a course or assignment from any view and return to where I was.” |
| 1:46 | Select **Too much work, too little time**. Open **Planner** and choose **Generate**. | “When the work does not fit, the preview tells me exactly what is left. Systems lab needs two more hours and Design critique needs another 90 minutes.” |

## Try the recovery paths

- In the normal scenario, change the plan name. In **Demo tools**, select **Fail next save**. Try saving twice. The first attempt keeps the draft visible and the second persists it. Reload to check the saved name.
- From the original 08:00 sample, use **Simulate deadline change**. In Planner, update the plan task data and regenerate. The two-hour lab now needs to finish by noon. The meeting interrupts the available time.
- Search the Task list and switch to Completed. The sample has seven assignments, one already complete, and two events. A duplicate from two calendars counts once.

## Recording and storage

`npm run walkthrough` builds the offline demo and records a silent Chinese walkthrough with captions in `artifacts/Canvas-Planning-Calendar-Walkthrough.mp4`. It needs Playwright Chromium, FFmpeg and ffprobe. The recording uses a fresh offline browser profile and verifies the downloaded calendar.

The demo uses the same views and scheduling code as the extension. Its clock and failure controls apply only to fictional data. Save before reloading. Changes to an unsaved draft stay in memory. Browser profiles, file locations and server addresses can have separate storage. If storage is blocked or full, enable local storage or free space and retry. Use **Reset demo** only if you are ready to discard changes to the selected sample.

For a busy port, try `node scripts/preview.mjs --port=4175 --timeout=3600`. You can also open the offline file directly.
