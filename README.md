# Daily Ops & Job-Hunt Tracker

Local-first daily operations, habit, and job-hunt tracker with streaks, follow-up reminders, and CSV/Markdown export.

![CI](https://github.com/aguirre546/daily-ops-tracker/actions/workflows/ci.yml/badge.svg)

A zero-dependency browser cockpit for daily focus habits, job applications, and study/ops time logs. Everything stays in `localStorage`. There is no account, database, or build step.

## Features

- **Daily check-in and streaks.** Track repeatable ops/study habits, check them off per day, and see current streak, longest streak, and a 14-day completion heatmap. Seeded habits: Apply to 2 roles, WQU Lab session, 1 GitHub commit.
- **Job application pipeline.** Record company, role, status (Applied, Interview, Offer, Rejected, Ghosted), date applied, last contact, link, and notes. Applications that have gone 7+ days without contact (threshold is configurable) are highlighted, with a one-click follow-up filter.
- **Focus / study log.** Log time blocks in Job Hunt, WQU Labs, Ops Projects, and Content, with daily and rolling 7-day totals.
- **Exports and backup.** Download applications as CSV, copy a Markdown daily standup or weekly recap, and export or restore a full JSON backup.

## Requirements

- Node.js 18 or newer
- A modern browser

No npm packages are required.

## Usage

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000). The static server binds to port `3000` by default. Override with `PORT` if needed:

```bash
PORT=4173 npm start
```

### Check in

1. Leave the check-in date on today, or pick an earlier day from the date field or heatmap.
2. Tap a habit to mark it done. Current and longest streaks update immediately.
3. Add or remove habits from the same panel.

A day counts toward the overall streak only when every current habit is checked. If today is still open, yesterday's streak stays visible.

### Track applications

1. Add a company and role. Status defaults to Applied and the applied date defaults to today.
2. Update last contact when you hear back or send a follow-up.
3. Use **Show follow-ups due** to list Applied, Interview, and Ghosted roles whose last contact (or applied date, if last contact is empty) is at least the configured number of days ago.

Offer and Rejected roles are excluded from follow-up alerts.

### Log focus time

Enter a date, category, and minutes. The panel shows today's totals and the last 7 days by category.

### Export

- **Export applications CSV** downloads the pipeline.
- **Copy daily standup** / **Copy weekly recap** put Markdown on the clipboard and in the preview pane.
- **Export JSON backup** / **Import JSON backup** move the full cockpit between browsers or machines.

Imported JSON is validated and normalized before it replaces local data.

## Tests

```bash
npm test
```

`npm test` runs `node --test`, which discovers the suites under `test/`.

Tests use the built-in `node:test` runner and cover streak calculation, follow-up due logic, CSV serialization, Markdown recaps, backup restore, and the static server.

## Project layout

```
server.js                 Zero-dependency static file server
public/index.html         App shell
public/css/styles.css     Responsive UI
public/js/app.js          Browser UI and localStorage wiring
public/js/dates.js        Local calendar helpers
public/js/streaks.js      Streaks and 14-day heatmap
public/js/followups.js    Follow-up due logic
public/js/csv.js          Application CSV export
public/js/recap.js        Daily standup and weekly recap Markdown
public/js/time.js         Focus-log totals
public/js/store.js        State defaults, validation, backup
test/                     node:test suites
```

## License

MIT
