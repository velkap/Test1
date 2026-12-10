# Dave's Action Organiser

A digital version of the paper Action Organiser templates, built as an installable web app (PWA) for iPhone and iPad.
One reference ID links everything: **Meeting M12 → action M12.3 → Master tracker → Waiting on → Stakeholder log → Weekly review.**

## What's inside
Today dashboard · Quarterly Big Goals · Ideal Week · Monthly & Weekly planners (Big 3) · Habit tracker ·
Meeting notes & actions (auto-numbered REFs) · Master action tracker · Waiting On (3 chase boxes + escalate) ·
Stakeholder map & logs · Project trackers (6-month) · Ideas · End-of-week review · Backup/restore.

## Run / install
It is plain static files (no build step): `index.html`, `manifest.webmanifest`, `sw.js`, icons.
Host the folder on any HTTPS static host (e.g. GitHub Pages, Netlify), open the URL in Safari on the iPhone/iPad,
then Share → **Add to Home Screen**. It then runs full-screen and offline.
Locally: `python3 -m http.server` and open http://localhost:8000.

## Data
Stored on-device (localStorage). Use Settings → Export / Import to back up or move data between devices.
