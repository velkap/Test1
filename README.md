# Test1

## Tasks & Reminders Dashboard

A lightweight, self-contained web dashboard for tracking tasks and reminders. No build step or backend required — open `index.html` in a browser, or serve the folder with any static file server:

```
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

### Features

- Add tasks or reminders with an optional due date/time, type, and priority.
- Summary cards for **Total**, **Overdue**, **Due Today**, **Upcoming**, and **Completed** counts — click a card to filter the list.
- Filter tabs for the same categories, plus one-click "Clear completed".
- Data persists locally in the browser via `localStorage`.
- Light/dark theme aware, responsive layout.

Files: `index.html`, `styles.css`, `app.js`.

### Tests

End-to-end tests use [Playwright](https://playwright.dev/):

```
npm install
npx playwright install --with-deps chromium
npm test
```

CI runs the same suite on every push and pull request (see `.github/workflows/ci.yml`).
