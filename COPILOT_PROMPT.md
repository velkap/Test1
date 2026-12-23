# Prompt: build "Dave's Action Organiser" in Copilot

Attach `Dave_Organiser.pdf` (the 9 printed templates) to the chat, then paste everything below the line.

Notes for you (not part of the prompt):
- Output is large (~1,500 lines). If Copilot truncates, ask it to continue, or split into `index.html`, `app.css`, `app.js` and add them to the service-worker cache list.
- Copilot cannot create binary files: make the three PNG icons (180/192/512) yourself if it can't.
- Microsoft sign-in needs (a) the app hosted on HTTPS, and (b) an app registration in Microsoft Entra ID that you or your IT team create. Copilot cannot do either. Microsoft endpoint and permission names in this prompt are written from memory: the prompt tells Copilot to verify them, and you should too.
- Design rationale: the "Effectiveness features" section is based on a web look at widely recommended task/planning apps (Todoist, Things 3, Sunsama, Akiflow, Motion). "Most effective" is not objectively measurable and most sources are editorial or vendor-written, so treat it as inspiration, not evidence. Sources: Todoist Quick Add help (todoist.com/help/articles/use-task-quick-add-in-todoist-va4Lhpzz), Sunsama daily planning and shutdown (sunsama.com/features/daily-planning-and-shutdown), Akiflow features (akiflow.com/features), Things 3 on the App Store, and 2026 roundups such as dev.to/jdekant/the-best-task-apps-of-2026-an-in-depth-review-5gi5. Motion-style fully automatic AI scheduling was deliberately NOT copied.
- Not tested by the author: sign-in from an iOS Home Screen (standalone) web app, and a real Microsoft tenant.

---

You are a senior front-end engineer. I have attached a PDF ("Dave Organiser") containing 9 printed organiser templates. Treat the PDF as the source of truth for layout, section names, wording and colours. Build **"Dave's Action Organiser"**: a digital version of that paper system that brings every template together in one app, plus a Microsoft sign-in screen and integration with Outlook (calendar) and Microsoft To Do / Tasks. It must work well on iPhone and iPad and be installable from Safari via "Add to Home Screen" (a PWA). Work in stages (listed at the end). Finish and show each stage before moving on. Ask me if anything is unclear rather than guessing. Do NOT invent API names, endpoints, permission scopes or library functions: when unsure, tell me to verify it in the current official docs.

## Tech constraints
- Static files only, no backend, no build step, no frameworks, no CDNs, no external libraries: `index.html` (inline CSS + JS), `manifest.webmanifest`, `sw.js`, PNG icons (180, 192, 512). Microsoft sign-in is written by hand (OAuth 2.0 authorization-code flow with PKCE using `fetch` and `crypto.subtle`), so no sign-in library is needed.
- All organiser data is stored on the device in localStorage under one key as one JSON state object. Save on every edit (debounced ~300 ms) and on `pagehide` / `visibilitychange`. Call `navigator.storage.persist()` if available.
- Works fully offline (everything already synced stays visible and editable); only syncing needs network.
- Service worker: network-first with cache fallback; only same-origin GETs; never intercept calls to Microsoft. Register it only on http(s), never file://.

## iPhone / iPad requirements
- Viewport meta with `viewport-fit=cover`; pad top and bottom with `env(safe-area-inset-*)`. Apple meta tags: `apple-mobile-web-app-capable`, status bar `black-translucent`, `apple-touch-icon`.
- Every input, textarea and select must have font size >= 16px (prevents iOS zoom-on-focus). Tap targets >= 38px. Use native `<input type="date">` / `type="time"`.
- Below 900px wide: fixed bottom tab bar (Today, Week, Meetings, Actions, People, More). At 900px and above: left navy sidebar listing every section, grouped (Plan / Capture & track / Relationships / Reflect / System).
- Responsive rows: phones = stacked cards; iPad (760–1359px) = two-line rows; 1360px and above = single-row table with a header.
- Ideal-week grid: `touch-action: pan-y`; tap to paint on touch; mouse/pen may drag-paint.

## Visual design (match the PDF)
- Palette: navy #1B2A4E, slate #2E4373, amber #F5A623, coral #E8654A, purple #7B68EE, green #5CB85C, page bg #E9ECF4, card white, tint #F4F6FB, line #D5DAE6.
- Every page: navy header band, UPPERCASE bold title, muted subtitle, 5px amber bottom border. Rounded bordered cards; coloured "band" headings in white bold uppercase. Status dots: In progress = amber, Blocked = coral, Done = green. Large custom checkboxes. System font stack (-apple-system).

## Core concept: one reference ID links everything
- Every meeting gets an auto-incrementing ID (M1, M2…). Actions in a meeting are numbered so each has a REF like M12.3 (never reused after deletion). Actions created outside a meeting get A1, A2…
- ONE global `actions` array feeds the Master tracker, Waiting On, meeting pages, Today and Review: nothing is copied.
- An action is "mine" if the owner is blank, "Me", or my name from Settings. Any other owner = "waiting on someone" and appears automatically on Waiting On.
- Flow shown in the app: 1 Capture (meetings) → 2 Transfer (master tracker) → 3 Delegate & chase (waiting on) → 4 Stakeholders → 5 Review.

## Data model (suggested)
```
state = { name:'Dave', year, nextNo, nextA, capHours:6,
  tagDefs:{ fn:[...], oth:[...] },
  ms:{ clientId, tenant:'organizations', hint, skipped, demo, autoSync:true, writeBack:true, autoImport:false,
       hideAllDay:false, readOnly:false, rangeBack:7, rangeFwd:30, lists:[ids], listsInit, listCache:[{id,name,wk}],
       sendList, lastSync, err },                       // NEVER tokens
  cal:{ eventId:{ id,subject,date,time,end,isAllDay,cancelled,location,attendees[],imp,webLink,joinUrl,src:'outlook'|'ics' } },
  goals:{ 'YYYY-Qn':[3 goals {t,why,succ,links,miles:[{t,m,done}]}] },
  ideal:{ 'dayIdx-hour': brush1..5 },
  meetings:[{id,no,date,time,end,title,attendees,objective,notes,key,prep, outlookId?,webLink?,joinUrl?,location?,change?,gone?}],
  actions:[{id,ref,mid,n,text,owner,due,status:'prog'|'block'|'done',stake,asked,chased:0..3,closed,tags:[],
            est:minutes, plan:'YYYY-MM-DD' (planned for that day), imp:'high'|'' (priority),
            todoId?,todoListId?,snap?:{title,due,done},mod?,sent?,imp?,todoGone?}],
  stakeholders:[{id,name,role,infl:'H'|'L',int:'H'|'L',stance:'+'|'0'|'-',wants,matters,objective,cad,str:{'YYYY-Qn':1..5},log:[{d,t,ref,fu}],next,topic}],
  dayNotes:{ date:text },
  weeks:{ 'monday-date':{ big3:[{t,g,done}x3], days:{ date:[{t,done,tags}] }, rev:{rating,wins,improve,stake,top3:[3],learn,grate} } },
  habits:{ 'YYYY-MM':{ focus, ref, list:[{id,name,d:{1:1,…}}] } },
  projects:[{id,name,sponsor,start,end,goal,obj,mlab[6],road[6],miles[{t,mo,target,actual,status,ref}],health[6 x {rag,pct,upd,esc}],blockers,next}],
  ideas:[{id,t,d,act,park,share}] }
```
Set `closed` to today's date when an action becomes done and clear it otherwise. Merge saved state over defaults on load so new fields never break old data.

## Screens and behaviour
1. **Today**: greeting + date; Microsoft status bar (see below); five-step flow strip with live counts; **Today's plan** card (see Effectiveness features); stat tiles (Overdue, Due today, My open actions, Waiting on others); "Open actions by function / tag" counts linking to a filtered Master tracker; today's meetings plus un-imported Outlook events (each with an Import button); Weekly Big 3 (editable, tickable); today's tasks; overdue and due-today actions with a quick done button; Chase list (others' actions overdue or due within 2 days with fewer than 3 chases, plus a "Chased" button); stakeholder touchpoints due.
2. **Quarterly goals**: quarter navigator; 3 colour-coded goal cards (amber/coral/green): Goal, Why it matters, Success looks like, milestones (text, month, tick, add/remove). A "Linked project / refs" box shows linked projects, this week's linked Big 3 items and a free-text refs field.
3. **Ideal week**: Mon–Fri, 9AM–8PM hourly grid. Pick a colour (Deep work amber, Meetings slate, Stakeholders purple, Gym/energy green, Admin/email coral, Erase) then tap blocks. Hours per category; "Clear grid".
4. **Monthly planner**: month navigator; Mon–Sun grid (weekends shaded, today highlighted, ★ for key meetings, event titles on wide screens, dots on phones; un-imported Outlook events shown with a dashed outline). Tapping a day shows its meetings, Outlook events, actions due, a notes box and "+ Meeting". Below: "Key meetings this month — what must go well" (★ meetings with editable objective, Prep checkbox, M-ID).
5. **Weekly planner**: week navigator; key meetings with Prep done; Weekly Big 3 (outcome, Goal 1/2/3 select, done tick); Mon–Sun day boxes (3 default tasks Mon–Fri, 1 at weekends; add/remove) showing that day's meetings, Outlook events (tap to import) and due actions as chips.
6. **Habit tracker**: month navigator; month focus; habit rows with day-of-month tick cells in a horizontally scrolling table with a sticky name column; count and best streak; add/remove habits; new months copy previous names with empty ticks; end-of-month reflection.
7. **Meetings**: searchable list (newest first) with ID, title, date/time, ★, open/total actions; at the top, the Microsoft status bar and a "From Outlook — next 14 days (not yet meetings)" card with Import / "Import all N". Detail page: ID badge, title, date, time, ★ key, attendees, objective, Prep done; for Outlook meetings a card with "Join" and "Open in Outlook" buttons, location, and a dismissible "Moved in Outlook (was …)" / "Cancelled in Outlook" / "Not found in Outlook any more" notice; notes; the meeting's actions (auto REF, text, owner, stakeholder, due, status dots, done tick, delete, tags) with "+ Action". Delete the meeting after confirmation (also deletes its actions).
8. **Master action tracker**: all actions; filters (Open, Inbox (n), Next 7 days, Mine, Overdue, Today, Blocked, Done, All); search (also matches tags); tag filter (All / Untagged / each tag); source filter (All / From To Do / Created here); sorted by due date; REF links to its meeting; overdue dates in coral; inline editing.
9. **Waiting On**: actions whose owner isn't me: Who, What I need, Ref, Asked date, Due, three Chased checkboxes (tapping box n sets chased = n, tapping the current top box lowers it), status. "escalate" chip at 3 chases when not done. Open / Incl. done toggle; "+ Add" (asks who).
10. **Stakeholders**: 2×2 map (Influence vs Interest: Keep satisfied, Manage closely [highlighted], Monitor, Keep informed) with name chips + editable register (name, role, stance +/0/−, wants, link to log). Log page: name, role, influence H/L, interest H/L, what matters to them, my long-term objective, cadence (Weekly/Fortnightly/Monthly/Quarterly/Ad hoc), relationship strength 1–5 for Q1–Q4, linked open actions (matched by stakeholder name), conversation & commitment log (date, discussed/agreed, action/ref, follow-up by), next touchpoint and topic to raise.
11. **Projects** (3–6 months): list with latest RAG; detail with name, sponsor, start, end, linked quarterly goal, objective, 6-month roadmap (month label + notes), major milestones table (milestone, month, target, actual, status dots, ref), monthly health check M1–M6 (R/A/G, %, update, escalate tick), Blockers/decisions and Next steps (REF).
12. **Ideas**: coloured cards with Act on it / Park / Share checkboxes, "→ Make action", delete.
13. **Weekly review**: week navigator; rating 1–5; "Actions closed X / Y" computed automatically; Wins (show completed Big 3); Next week's top 3 with "Send to next week's Big 3"; What to improve; Open refs to carry forward (auto-listed); Stakeholder moves (auto-listed from that week's log entries); Key learning; Grateful for.
14. **How it connects**: five coloured step cards linking to screens.
15. **Settings**: name and year; Microsoft account panel; Tags manager; Export backup (Web Share API with a File if `navigator.canShare` allows, else a download) and Import backup (validate, confirm, replace); install instructions; erase-all with double confirmation. **Backups must exclude `ms` and `cal`**, and importing must keep this device's own `ms` and `cal`.
16. **More** (phone): the sections not on the tab bar.

## Tags (classifiers)
- Every action AND every weekly-planner day task can carry multiple tags. Show chips plus a "+ Tag" / "✎ Edit tags" button that opens a bottom sheet of toggle chips grouped Function / Other, with a Done button.
- Default Function tags: Base Rate, RFR, Lombard, Invoice Fin, Trade, Supply Chain, Recs, Reg, PBM, Change.
- Default Other tags: ILCO, India Board, Product, Mike LT, Sapna LT, Sapna.
- Settings can add/remove tags (removal strips it from all actions after confirmation).

## Effectiveness features (informed by Todoist, Things 3, Sunsama and Akiflow)
Add these on top of the base app. Keep each simple, deterministic and local (no AI service).
1. **Quick Add (Todoist-style natural language)**: a floating "+" button (bottom-right, above the tab bar; bottom-right of the page on iPad) and the keyboard shortcut Ctrl/Cmd + K open a bottom sheet with one text field (font >= 16px, auto-focused, Enter submits from anywhere in the sheet, Esc closes). As the user types, parse and show preview chips without losing focus (update only the preview element):
   - **Dates**: `today`, `tomorrow` (`tmr`), weekday names (`fri`, `next monday`, `on friday` = the next such day strictly after today), `next week` (= next Monday), `in 3 days` / `in 2 weeks`, `5 jan` / `jan 5th`, `25/12` (day/month, optional year; if already past, roll to next year). Validate real calendar dates. A "×" on the date chip stops date parsing for that entry so the words stay in the title (e.g. "Monthly report" must not become a date).
   - `@Tag` matches a tag name ignoring case, spaces and punctuation (`@baserate` = Base Rate) or a unique prefix; unknown `@words` stay in the text.
   - `p1` = priority (importance high). `~30m`, `~1h`, `~1h30m` = time estimate. `+Name` = owner (match existing stakeholders/owners by full name, prefix or first name, else capitalise the typed name) so it lands on Waiting On. `#M12` attaches the action to an existing meeting M12 (ref becomes M12.n; ignore unknown meeting numbers).
   - Checkbox "Add to today's plan". After adding, close the sheet and toast "Added M12.4 · due Fri 25 Dec".
2. **Today's plan (Sunsama-style capacity-aware daily plan)**: a Today card with a progress bar of planned time vs capacity. Settings has "Hours I can plan per day" (default 6). Time used = known meeting minutes today (imported Outlook meetings store `end`) + estimate of each planned action (default 30 min if none). Colour the bar green / amber above 85% / coral when over, and when over say "over by 1h 15m: move something to tomorrow". Each planned row has a done tick, text, estimate select (15m, 30m, 45m, 1h, 1h 30m, 2h, 3h, 4h) and a remove "×". Planned items from earlier days that are not done show as "carried over".
   - "+ Plan" opens a sheet listing planned items (checked) then candidates (open, mine, not already planned) ordered: overdue, due today, priority, due within 3 days, other dated, undated. Tick to add/remove; preserve the sheet's scroll position on each toggle.
   - "Suggest day" adds, in that order, only urgent items (overdue, due today, priority, due within 3 days; never blocked ones) that still fit in the remaining capacity, then toasts the result.
   - "Shutdown" opens a sheet: how many actions were closed today (and about how much planned time was done), each unfinished planned item with buttons "Tomorrow" (next working day; "Monday" on Fridays) and "Drop" (removes from the plan only; the action stays in the tracker), "Carry all to tomorrow", a link to the weekly review on Fridays, and "Close the day".
3. **Inbox and horizon views (Things 3 / Akiflow)**: Master tracker filters "Inbox" (open, mine, no due date, not planned; show the count in the label) and "Next 7 days" (open and due within 7 days, including overdue). Today's plan card shows an "Inbox · N to triage" link when there are inbox items.
4. **Priority flag**: every action row has a "☆ Priority" / "❗ Priority" toggle chip (stored as `imp`). It syncs to To Do importance for linked tasks.
5. **Undo instead of confirm for deleting an action**: snapshot state, delete, show a toast with an "Undo" button for ~7 s that restores the snapshot. (Keep confirmations for deleting meetings, projects, stakeholders and for erase-all.)
6. Layout robustness: grid children must have `min-width: 0` and card headers must wrap so long button rows never make the page wider than the phone screen. Test every screen at 390px for horizontal overflow (`documentElement.scrollWidth === clientWidth`).

## Login screen / single sign-on
- A full-screen navy overlay shown on first launch (when `ms.skipped` is false and not connected) with the app's cover branding (the "DAVE'S / ACTION ORGANISER / Meetings → Actions → Stakeholders → Done" look from the PDF cover) and a white card containing:
  1. **Sign in with Microsoft** (primary amber button): single sign-on with a work or school account; reuses an existing Microsoft session where there is one (do not send `prompt`).
  2. **Preview with sample Outlook data** (demo mode, below).
  3. **Continue without signing in** (sets `ms.skipped`; the app then works purely locally and shows a small "Connect Outlook" bar).
  4. **Show/Hide connection setup**: Client ID, Directory (tenant; default `organizations`), optional work e-mail (sent as `login_hint`), the exact **redirect URI to register** (selectable text), and 4 short setup steps.
  5. Reassurance text: tasks and notes stay on the device; signing in only lets the app read the calendar and To Do from Microsoft.
- If "Sign in" is pressed with no Client ID, open the setup section and show a toast instead of redirecting.
- The login is not an app lock (data is local anyway); say so in the README.
- Provide a constant near the top of the script, `MS_DEFAULTS = { clientId:'', tenant:'organizations' }`, so the owner can hard-code the Client ID once registered.

## Microsoft sign-in mechanics (verify every name against current Microsoft docs)
- Authority: `https://login.microsoftonline.com/{tenant}/oauth2/v2.0` with `/authorize` and `/token`.
- **Redirect URI** = `location.origin + location.pathname` with a trailing `index.html` removed (so `/Test1/` and `/Test1/index.html` register as one address). Because the app uses `#/route` hash routing, use `response_mode=query` and read `?code=&state=` on load, then `history.replaceState` to clean the URL.
- PKCE: random 48-byte code verifier and 16-byte state (base64url from `crypto.getRandomValues`), challenge = base64url(SHA-256(verifier)), method `S256`. Store verifier + state + timestamp in their own localStorage key (not sessionStorage: an installed iOS web app may lose it), delete after use, reject if state mismatches or older than ~20 minutes.
- Token request: `POST` form-encoded to `/token` with `grant_type=authorization_code`, `client_id`, `code`, `redirect_uri`, `code_verifier`, `scope`. Refresh with `grant_type=refresh_token`. Handle `invalid_grant`-type failures as "session expired — sign in again".
- Scopes (delegated, least privilege): `User.Read offline_access Calendars.Read` plus `Tasks.ReadWrite`, or `Tasks.Read` when read-only mode is on. Verify names, and whether admin consent is typically required.
- Store `{access, refresh, exp, account:{name,email}}` in a **separate** localStorage key. Never put tokens, the client ID or Graph data in the backup. After sign-in call `GET /me?$select=displayName,mail,userPrincipalName` to show the account name.
- Graph client: `https://graph.microsoft.com/v1.0`; bearer header; follow `@odata.nextLink`; on 401 refresh once and retry; on 429 wait `Retry-After` (cap ~8 s) and retry once; throw errors carrying `.status`. Friendly messages for: not signed in / session expired, permission denied (organisation may need to approve the app), throttled, offline.
- iOS caution: sign-in redirects inside a Home Screen (standalone) web app can behave differently from Safari. Use the redirect flow (never popups), and tell me clearly if it fails and what the fallback is. SPA refresh tokens may expire after a limited time (I believe ~24 h; verify), so handle "sign in again" with a clear banner, never a crash.

## Calendar → meetings
- Read `GET /me/calendarView?startDateTime=…&endDateTime=…&$select=id,subject,start,end,isAllDay,isCancelled,location,attendees,importance,webLink,onlineMeeting&$top=100` for the sync window (days back / ahead from Settings, default 7 / 30). calendarView returns expanded recurring occurrences.
- Times: send `Prefer: outlook.timezone="<device IANA time zone>"`. If Microsoft rejects it (HTTP 400), retry with `"UTC"` and convert each non-all-day event to local time in JavaScript; take the date part of all-day events directly. Parse `dateTime` strings by slicing (`YYYY-MM-DD`, `HH:MM`), not with `new Date` on a zone-less string.
- Cache events in `state.cal` (replace the cached outlook events inside the window on each sync). Un-imported events show read-only on Today, Week, Month and in the Meetings "From Outlook" card.
- **Import as meeting**: creates a normal meeting with the next M-number: subject→title, date/time, attendees (names), location, `webLink`, online-meeting join URL, `outlookId` for de-duplication; ★ key is pre-set when importance is high. "Import all" and an optional "auto-import new meetings" toggle. Importing twice never duplicates.
- **Source of truth**: Outlook owns title, date, time, attendees, location (refreshed every sync; record a visible `change` note when date/time moved; flag `gone` when an imported meeting inside the window is no longer returned; show cancelled). The organiser owns notes, objective, actions, tags, ★ and prep: a sync must never overwrite them.

## To Do → actions (two-way)
- `GET /me/todo/lists`; on first sync select the default list (`wellknownListName` = `defaultList`) only; the user ticks others (e.g. Flagged email) in Settings. Read `GET /me/todo/lists/{id}/tasks?$top=100` for selected lists.
- Import each **not-completed** task as an action: title→text, owner "Me", due date (date part of `dueDateTime`), `importance` high→flag, `categories` that match a tag name (case-insensitive) → tags, plus `todoId`, `todoListId`, and a snapshot `snap = {title, due, done}`. Never import already-completed tasks.
- Reconcile existing linked actions each sync using the snapshot: `localChanged` / `remoteChanged` compare title, due and done-ness (ignore the app's "blocked" status). If only remote changed → pull. If only local changed → push. If both changed → the newer wins, comparing `lastModifiedDateTime` with the action's local `mod` timestamp (set `mod` on every local edit of text/due/status). Update the snapshot after either direction. A task that has disappeared from a fetched list → mark the action "removed in To Do" (never delete it).
- Write-back: `PATCH /me/todo/lists/{listId}/tasks/{taskId}` with `title`, `dueDateTime` (object, or `null` to clear), and `status: 'completed' | 'notStarted'` only when done-ness changed. Debounce pushes (~1.5 s) after edits. Respect the "write changes back" and "read-only" settings.
- **"→ To Do"** button on any unlinked action: `POST …/tasks` into the chosen list (Settings: "→ To Do sends to") with title `"[M12.3] text"` (strip that prefix when comparing), importance, due date and `categories` = its tags; then link it (`todoId`, `sent`). Linked actions show a "To Do ✓" chip (and "❗ high", "removed in To Do").
- Deleting an organiser action must NOT delete the To Do task.

## Sync orchestration and UI
- `msSync(manual)`: skip if already syncing or offline (toast only when manual); run calendar then To Do independently so one failure doesn't block the other; collect errors; record `lastSync` unless both failed; re-render without stealing focus (skip re-render while an input/textarea/select is focused).
- Auto-sync on app open and when the app becomes visible again, at most every 5 minutes, only if connected and enabled.
- Status bar card (Today and Meetings): "● account name · Outlook & To Do synced N min ago · [Sync now]", with an error line and a "Sign in" button when the session expired. When skipped and not connected: "Outlook calendar & To Do are not connected · [Sign in with Microsoft]".
- Settings → Microsoft account: connected chip + name + e-mail, last sync + last error, Sync now, Sign out (confirm; removes tokens and cached calendar, keeps all organiser data), toggles (auto-sync, write back, auto-import, hide all-day, read-only), days back/ahead, list checkboxes, "→ To Do sends to" list, collapsible Connection setup, and **Import .ics file**.

## Demo mode ("Preview with sample Outlook data")
- Routes all Graph calls to an in-memory mock with the same shapes as the real API, so the whole sync code path runs without a Microsoft account: 7 sample events relative to today (a Teams meeting today, a 1:1, a high-importance "ILCO pre-read", an all-day event, one in the past), 2 To Do lists (Tasks = default, Flagged email), 4 tasks including one completed and ones with categories matching tags (Recs, Reg + PBM, India Board, Invoice Fin). Mock supports GET lists/tasks, POST and PATCH tasks.
- Mark clearly as "Sample data"; "Sign out" removes demo-imported meetings and actions (ids starting `demo-`).

## .ics fallback (no sign-in needed)
- Parse VEVENT: SUMMARY, UID, LOCATION, STATUS (skip CANCELLED), DTSTART/DTEND (UTC `…Z` → local time; floating or TZID → wall time as written; `VALUE=DATE` → all-day), ATTENDEE `CN=`, RRULE (import first occurrence only and tell me how many were recurring). Unfold folded lines. Import events from 7 days ago onward into `state.cal` with `src:'ics'` (id `ics-<uid>-<date>`); they then behave like Outlook events (import as meeting). A later Microsoft sync must not delete `ics` events.

## Quality bar
- Escape ALL user and Microsoft-supplied text (subjects, attendee names, locations, task titles) before inserting into HTML, including attributes.
- Typing in a field must not lose focus (save on input; re-render only for structural changes). Preserve scroll on re-render. Hash routing (`#/meetings/5`) so Back works.
- No console errors. Test at 390px, 820px and 1180px widths. Include (or describe) tests for: first-run gate; sign-in URL contains client id, tenant, PKCE S256 challenge, redirect URI and scopes; state mismatch rejected; code exchange sends the verifier; refresh grant used after expiry; tokens never appear in saved state or backup; import de-duplication; To Do pull/push/conflict; demo mode end to end; .ics import.

## Build in stages
1. App shell, router, state/save, navigation, design system, Settings with backup/restore, PWA files and icons.
2. Meetings + actions + Master tracker + Waiting On + Today.
3. Tags.
4. Planners: goals, ideal week, month, week, habits.
5. Stakeholders, projects, ideas, weekly review, guide.
6. Effectiveness features: Quick Add, Today's plan + shutdown, Inbox / Next 7 days filters, priority flag, undo, overflow checks.
7. Login/SSO screen, Microsoft sign-in (PKCE), token storage, Graph client, Settings panel, **demo mode**.
8. Calendar read + import as meetings + de-duplication + change/cancel notices.
9. To Do read + import as actions, two-way sync, "→ To Do", tag mapping, source filter.
10. `.ics` fallback, README (setup steps for the Entra app registration, redirect URI, permissions, hosting on HTTPS).

After each stage, list what you built, what to test, and any API or permission detail I should verify in Microsoft's docs.
