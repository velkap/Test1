# Test1

This repo hosts two independent static web apps.

## Dave's Action Organiser

A digital version of the paper Action Organiser templates, built as an installable web app (PWA) for iPhone and iPad.
One reference ID links everything: **Meeting M12 → action M12.3 → Master tracker → Waiting on → Stakeholder log → Weekly review.**

### What's inside
Today dashboard · Quarterly Big Goals · Ideal Week · Monthly & Weekly planners (Big 3) · Habit tracker ·
Meeting notes & actions (auto-numbered REFs) · Master action tracker · Waiting On (3 chase boxes + escalate) ·
Stakeholder map & logs · Project trackers (6-month) · Ideas · End-of-week review · Backup/restore ·
quick-capture (floating **+** button on every screen to add an Action, Meeting or Idea without navigating) ·
local reminders (Settings → Reminders: a notification when a meeting is starting soon, and a once-a-day nudge
for actions due or overdue, while the app is open or installed on your Home Screen).

### Run / install
It is plain static files (no build step): `index.html`, `manifest.webmanifest`, `sw.js`, icons.
Host the folder on any HTTPS static host (e.g. GitHub Pages, Netlify), open the URL in Safari on the iPhone/iPad,
then Share → **Add to Home Screen**. It then runs full-screen and offline.
Locally: `python3 -m http.server` and open http://localhost:8000.

### Data
Stored on-device (localStorage). Use Settings → Export / Import to back up or move data between devices.

## Tasks & Reminders Dashboard

A lightweight, self-contained web dashboard for tracking tasks and reminders, in [`tasks-dashboard/`](tasks-dashboard/). No build step or backend required — open `tasks-dashboard/index.html` in a browser, or serve the folder with any static file server:

```
cd tasks-dashboard && python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

### Features

- Add tasks or reminders with an optional due date/time, type, priority, tags, and a repeat schedule (daily/weekly/monthly).
- Summary cards for **Total**, **Overdue**, **Due Today**, **Upcoming**, and **Completed** counts — click a card to filter the list.
- Filter tabs for the same categories, a text search box, and a tag filter, plus one-click "Clear completed".
- Edit any item in place (✎), or delete it (×).
- Completing a recurring item automatically creates its next occurrence.
- Optional browser notifications for items that become due or overdue while the page is open ("🔔 Enable reminders").
- Data persists locally in the browser via `localStorage`.
- Light/dark theme aware, responsive layout.

Files: `tasks-dashboard/index.html`, `tasks-dashboard/styles.css`, `tasks-dashboard/app.js`.

### Tests

End-to-end tests use [Playwright](https://playwright.dev/):

```
npm install
npx playwright install --with-deps chromium
npm test
```

CI runs the same suite on every push and pull request (see `.github/workflows/ci.yml`).
