# QueueLens Test Report

Last updated: 2026-12-24. Applies to branch `feat/next-build` (local commits 0715d51 and 67e27b2 plus the CI workflow change). Statements below are limited to evidence the project owner pasted or that can be read from the repository.

## 1. Previously confirmed manual tests (before the next build)
Live deployment, synthetic CSV of 22 records: 20 valid, 1 needs review (row 22, QL-1021, invalid created timestamp), 1 excluded duplicate (row 23, QL-1001); 21 tickets displayed. Observed (reference-time dependent): total 21, open 13, resolved 8, compliance 30.6%, SLA misses 25, avg first response 7.6 h, median 2.5 h, avg resolution 39.3 h, median 30.2 h, unassigned open 2. Also confirmed manually: filters update results; Export CSV opens in Microsoft Excel; Clear data removes the report from the interface.

## 2. Automated tests (this build)
Command: `npm test` (runs `node --test tests/engine.test.js tests/dom.test.js`).
Owner-run result, local Windows machine, Node v26.7.0, npm 11.19.0, jsdom 30.1.3: **19 tests, 19 passed, 0 failed.**

Engine tests (13, `tests/engine.test.js`): CSV quoting, commas, newlines and escaped quotes; semicolon/tab delimiters, BOM, CRLF; column auto-mapping and missing columns; date parsing (invalid, empty, local-time consistency, offsets, DD/MM vs MM/DD, impossible dates); duplicate, missing-ID and invalid-timestamp validation; unassigned handling; SLA outcomes (Met, Breached, On track, Overdue, Not measurable, Needs review); backlog aging buckets and boundaries; sanitizer behavior for dangerous prefixes including whitespace-led; `ticketsToCSV` round trip with hostile values; Unassigned fallback and CRLF separators; structure check that `app.js` has no sanitizer of its own.

DOM tests (6, `tests/dom.test.js`, jsdom running the real index.html, engine.js and app.js): upload through the real change handler with dashboard and data-quality counts; filters (status, priority, assignee, combined, search) against hand-computed results; export button writes only the filtered tickets; hostile values neutralized in export and not rendered as HTML; Clear data leaves no ticket text in the DOM and restores the upload screen; index.html references only local scripts and styles in the right order and the app makes no fetch/XHR/sendBeacon calls through upload, filter, export and clear.

Limits of these tests: jsdom is not a real browser, so layout, print styles, focus rings, keyboard behavior and real file downloads are not exercised. Expected values are hand-written in the test files.

## 3. Continuous integration
Workflow `.github/workflows/deploy.yml`: `test` job on pushes to main and pull requests; `deploy` job only on pushes to main after `test` passes.
- Workflow reviewed locally (diff checked, YAML structure parsed). 
- GitHub Actions result for the draft pull request: **not recorded in this report yet.** Add the pull request link, head SHA, run URL and result here once verified.

## 4. Other checks performed
`node --check` on app.js and engine.js: pass (owner-run). Source search found no remaining `sx` in app.js. Earlier build: SVG files parsed as valid XML; ZIP extracted cleanly.

## 5. Not performed
Manual browser testing of the new UI (layout at 375/768/1280 px, print preview, keyboard-only flow, focus ring); re-running the manual baseline (section 1) against this build; opening an export of this build in Excel; browser Network-tab inspection; accessibility audit (screen reader, measured contrast); cross-browser tests; 50,000-row performance benchmark; import-robustness cases (unclosed quote, ragged rows, empty, header-only, over 10 MB); testing with real Zendesk/Freshdesk exports; a GitHub Actions run (see section 3).

## 6. Manual regression checklist
1. Import the 22-row baseline CSV: 20 valid / 1 review / 1 excluded / 21 shown; rows 22 and 23 listed.
2. Explore sample report loads. 3. Change each filter and search: KPIs and tables update. 4. Edit an SLA target: statuses change. 5. Export CSV: opens in Excel, 13 columns, a cell "=1+1" appears as text. 6. Clear data: report empty, upload screen back. 7. Keyboard only: Tab to the upload button, Enter opens the picker, focus ring visible. 8. Network tab during an import: no requests. 9. 375 px width; print preview. 10. Semicolon-delimited file.

## 7. Known issues and risks
- Items in section 5 are unverified.
- SLA misses count response and resolution outcomes separately (relabelled, not changed).
- Timestamps without an offset use the browser's local time zone.
- The ticket table shows the first 200 rows only.
- SLA target edits are not reset by Clear data (by code inspection; not tested).
