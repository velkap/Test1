# Test1

This repo hosts two independent static web apps.

## Dave's Action Organiser

A digital version of the paper Action Organiser templates, built as an installable web app (PWA) for iPhone and iPad.
One reference ID links everything: **Meeting M12 → action M12.3 → Master tracker → Waiting on → Stakeholder log → Weekly review.**

### What's inside
Today dashboard · Quarterly Big Goals · Ideal Week · Monthly & Weekly planners (Big 3) · Habit tracker ·
Meeting notes & actions (auto-numbered REFs) · Master action tracker · Waiting On (3 chase boxes + escalate) ·
Stakeholder map & logs · Project trackers (6-month) · Ideas · End-of-week review · Backup/restore.

### Run / install
It is plain static files (no build step): `index.html`, `manifest.webmanifest`, `sw.js`, icons.
Host the folder on any HTTPS static host (e.g. GitHub Pages, Netlify), open the URL in Safari on the iPhone/iPad,
then Share → **Add to Home Screen**. It then runs full-screen and offline.
Locally: `python3 -m http.server` and open http://localhost:8000.


### Effectiveness features
- **Quick Add** (the "+" button or Ctrl/Cmd+K): type `Chase Sam on pricing fri @Lombard p1 +Priya ~30m #M12` and it picks out the date, tags, priority, owner, estimate and meeting.
- **Today's plan**: plan the day against your capacity (default 6 h, includes imported meeting time), "Suggest day", and an end-of-day **Shutdown** that carries or drops what's left.
- **Inbox** and **Next 7 days** views, a **Priority** flag on every action, and **Undo** when deleting an action.

### Outlook calendar & Microsoft To Do (optional)
A sign-in screen offers **Sign in with Microsoft** (single sign-on), **Preview with sample Outlook data**, or **Continue without signing in**.
- **Calendar** → Outlook events appear on Today / Week / Month and in a "From Outlook" inbox; import one (or all) as a numbered meeting (M12). Outlook owns title/date/time/attendees; notes, actions, tags and ★ stay in the organiser.
- **To Do** → tasks from the lists you choose become actions (categories matching your tags become tags). Done / due date / title sync both ways; "→ To Do" sends an organiser action to To Do as `[M12.3] title`.
- **Fallback** → Settings → Import .ics file (no sign-in needed).

Setup (one-off, in Microsoft Entra admin center → App registrations): New registration → platform *Single-page application* → redirect URI = the app's own address (shown in Settings → Connection setup) → delegated Microsoft Graph permissions `User.Read`, `Calendars.Read`, `Tasks.ReadWrite` (or `Tasks.Read`). Paste the Application (client) ID into the app, or set `MS_DEFAULTS.clientId` in `index.html`. Your IT admin may need to grant consent.
It uses OAuth 2.0 authorization-code + PKCE directly from the browser: no backend, no client secret. Tokens are stored in a separate localStorage key and are never included in backups.

### Data
Stored on-device (localStorage). Use Settings → Export / Import to back up or move data between devices.

## Tasks & Reminders Dashboard

A lightweight, self-contained web dashboard for tracking tasks and reminders, in [`tasks-dashboard/`](tasks-dashboard/). No build step or backend required — open `tasks-dashboard/index.html` in a browser, or serve the folder with any static file server:

```
cd tasks-dashboard && python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

### Features

- Add tasks or reminders with an optional due date/time, type, and priority.
- Summary cards for **Total**, **Overdue**, **Due Today**, **Upcoming**, and **Completed** counts — click a card to filter the list.
- Filter tabs for the same categories, plus one-click "Clear completed".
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
