# QueueLens

Free, privacy-first, browser-based analyzer for helpdesk ticket CSV exports: SLA estimates, backlog aging, team workload and data quality.
Live: https://manayab.github.io/Queue-Lens/

## Who it is for
Support managers and operations analysts on small teams who export tickets and need a quick operational report.

## Workflow
1. Open the site and choose a CSV (max 10 MB, 50,000 rows), or use **Explore sample report** (synthetic data).
2. Confirm the column mapping and the date format.
3. Review the dashboard; adjust SLA targets, filter, search.
4. Export the filtered CSV or print the report; **Clear data** empties the report.

## Fields
Required: **Ticket ID**, **Created**. Optional: First response, Resolved, Status, Priority, Assignee. Columns are auto-suggested from header names; map manually when needed. Comma, semicolon or tab delimiters are detected. Specific helpdesk export formats (Zendesk, Freshdesk, etc.) have **not** been tested; use manual mapping.

Dates: ISO 8601 (with or without offset), DD/MM/YYYY or MM/DD/YYYY, chosen by you (never guessed). Timestamps without an offset are read in your browser's local time zone.
Resolved statuses: resolved, closed, solved, done, completed. Any other status counts as open (including pending).

## SLA methodology (QueueLens estimates)
Calendar hours only. Response = first response - created; resolution = resolved - created; compared with per-priority targets (editable; the defaults are demonstration values, not industry standards). Open tickets use the current time.
Statuses: Met, Breached, On track, Overdue, Not measurable (missing timestamp or target, or unrecognized priority), Needs review (invalid timestamp, or end before creation).
Compliance = Met / (Met + Breached + Overdue). "SLA misses" counts response and resolution outcomes separately, so one ticket can contribute twice.
Not implemented: business hours, holidays, pending-clock pauses, SLA-cycle reconstruction. These are not official helpdesk SLA values.

## Backlog aging (unresolved tickets, since creation)
Fresh 0-24 h, Aging 24-48 h, At risk 48-72 h, Critical 72 h+ (lower bound inclusive).

## Data quality
Valid; Needs review (invalid or missing created timestamp, etc.); Excluded (missing ticket ID, or a duplicate ID: first occurrence kept). Nothing is silently assumed.

## Export
Filtered tickets with age, bucket, SLA estimates and validation notes (13 columns). Cells starting with = + - @ (also after leading whitespace, or starting with tab/CR) are prefixed with an apostrophe to prevent spreadsheet formula injection. A single sanitizer lives in `engine.js`.

## Privacy architecture
No backend, accounts, analytics or third-party runtime requests. The CSV is read with the browser File API and kept in memory only; nothing is written to browser storage or URLs; imported values are HTML-escaped before display; Clear data empties the report from the page.
Evidence: source inspection, and automated tests that run the real page in jsdom and fail if the app calls `fetch`, `XMLHttpRequest` or `sendBeacon`. That is **not** a browser Network-tab audit, which is still recommended. Limits: browser extensions or a compromised device are outside QueueLens's control; the page itself is served by GitHub Pages.

## Browser requirements
A modern evergreen browser with JavaScript. Manual testing so far used recent Chrome only.

## Project structure
`index.html`, `style.css`, `app.js` (UI), `engine.js` (parsing, validation, SLA, aging, CSV export), `tests/`, `docs/`, `.github/workflows/deploy.yml`. The site is static and has no build step.

## Run locally
Site: `python -m http.server` in the repo root, then open http://localhost:8000. No Node needed.

## Tests
Requires Node >= 22.22.2 (needed by the dev-only test dependency jsdom 30.1.3; the site itself has no dependencies).
```
npm ci --ignore-scripts      # or: npm install --ignore-scripts
npm test                     # 19 tests: 13 engine + 6 DOM (jsdom)
```
See docs/TEST_REPORT.md for what is and is not covered.

## CI and deployment (GitHub Pages)
Settings > Pages > Source: **GitHub Actions**. The workflow has two jobs. `test` runs on pushes to `main` and on pull requests (Node 22, `npm ci --ignore-scripts`, `npm test`). `deploy` runs only for a push to `main` and only after `test` passes; it copies an explicit allowlist of site files into `dist/` (no `node_modules`, package files, tests or docs). The social preview image is `og-image.png` in the repo root.

## Known limitations
- Calendar-hour SLA only.
- The ticket table shows only the first 200 rows; no pagination yet.
- No large-file (50,000-row) benchmark yet.
- SLA target edits are not reset by Clear data (by code inspection; not covered by a test).
- Layout, print, keyboard use and Excel opening of exports are verified manually, not by automated tests.
- Accessibility is improved but not audited.
