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
Required: **Ticket ID**, **Created**. Optional: First response, Resolved, Status, Priority, Assignee. Columns are auto-suggested from header names; map manually when needed. Comma, semicolon or tab delimiters are detected. Specific helpdesk export formats (Zendesk, Freshdesk, etc.) have **not** been formally tested; use manual mapping.

Dates: ISO 8601 (with or without offset), DD/MM/YYYY or MM/DD/YYYY, chosen by you (never guessed). Timestamps without an offset are read in your browser's local time zone.
Resolved statuses: resolved, closed, solved, done, completed. Any other status counts as open (including pending).

## SLA methodology (QueueLens estimates)
Calendar hours only. Response = first response − created; resolution = resolved − created; compared with per-priority targets (editable; defaults are demonstration values). Open tickets use the current time.
Statuses: Met, Breached, On track, Overdue, Not measurable (missing timestamp or target / unrecognized priority), Needs review (invalid timestamp or end before creation).
Compliance = Met ÷ (Met + Breached + Overdue). "SLA misses" counts response and resolution outcomes separately, so one ticket can contribute twice.
Not implemented: business hours, holidays, pending-clock pauses, SLA-cycle reconstruction. These are not official helpdesk SLA values.

## Backlog aging (unresolved tickets, since creation)
Fresh 0–24 h · Aging 24–48 h · At risk 48–72 h · Critical 72 h+ (lower bound inclusive).

## Data quality
Valid; Needs review (invalid or missing created timestamp, etc.); Excluded (missing ticket ID, or a duplicate ID: first occurrence kept). Nothing is silently assumed.

## Export
Filtered tickets with age, bucket, SLA estimates and validation notes. Cells starting with = + - @ (or tab/CR) are prefixed with an apostrophe to prevent spreadsheet formula injection.

## Privacy architecture
No backend, accounts, analytics or third-party runtime requests; the CSV is read with the browser File API and kept in memory only; nothing is written to storage or URLs; imported values are HTML-escaped before display. This is verified by source inspection and a search for network/storage APIs; **network-level verification in a browser's Network tab is still recommended** (see docs/TEST_REPORT.md). Limits: browser extensions or a compromised device are outside QueueLens's control; the page is served by GitHub Pages.

## Browser requirements
A modern evergreen browser with JavaScript. Only recent Chrome has been used for manual testing.

## Run locally
`python -m http.server` in the repo root, then open http://localhost:8000. Tests: `node --test tests/engine.test.js` (Node 20+, no dependencies).

## Deploy (GitHub Pages)
Settings → Pages → Source: GitHub Actions. Pushing to `main` runs the unit tests, then publishes the static files. The social preview is `og-image.png` in the repo root.

## Known limitations
Calendar-hour SLA only; unassigned/assignee names are taken as-is; filtering, export and clear-data have no automated tests; the ticket table shows the first 200 rows; no large-file (50k rows) benchmark yet; accessibility is improved but not audited.
