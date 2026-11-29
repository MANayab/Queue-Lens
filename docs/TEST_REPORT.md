# QueueLens Test Report

## 1. Previously confirmed manual tests (live baseline, before this build)
Synthetic CSV, 22 records: 20 valid, 1 needs review (row 22, QL-1021, invalid created timestamp), 1 excluded duplicate (row 23, QL-1001); 21 tickets displayed. Observed (reference-time dependent): total 21, open 13, resolved 8, compliance 30.6%, misses 25, avg first response 7.6 h, median 2.5 h, avg resolution 39.3 h, median 30.2 h, unassigned open 2. Also confirmed manually: filters update results; Export CSV opens in Microsoft Excel; Clear data removes the report from the interface.

## 2. New automated tests (this build)
Run: node --test tests/engine.test.js on Node v22.23.4. Result: 9 tests, 9 passed, 0 failed.
Covered: CSV quoting/commas/newlines/escaped quotes; semicolon and tab delimiters, BOM, CRLF; column auto-mapping and missing columns; date parsing (invalid, empty, time-zone consistency, offsets, DMY vs MDY, impossible dates); duplicate/missing-ID/invalid-timestamp validation; unassigned; SLA scenarios (Met, Breached, On track, Overdue, Not measurable, Needs review); aging buckets and boundaries; formula-injection sanitization and CSV quoting.
Expected values are hand-written in the test file.

## 3. Other checks performed
JavaScript syntax check (node --check) on app.js and engine.js: pass. Source search of app.js/engine.js for fetch, XMLHttpRequest, sendBeacon, localStorage, sessionStorage, indexedDB and URLs: none found. SVG files parsed as valid XML. ZIP extracted successfully.

## 4. NOT performed
Browser testing of the new UI (layout, responsive, print); re-running the manual baseline against this build; automated tests for filtering, export file contents and clear-data DOM behavior; Network-tab privacy inspection; accessibility audit (screen reader, contrast measurement); cross-browser tests; 50,000-row performance; GitHub Actions run; testing with real Zendesk/Freshdesk exports.

## 5. Manual regression checklist (run on the deployed or local build)
1. Import the 22-row baseline CSV: 20 valid / 1 review / 1 excluded / 21 shown; rows 22 and 23 listed.
2. Sample report loads. 3. Change each filter and search: KPIs, tables update. 4. Edit an SLA target: statuses change. 5. Export CSV: opens in Excel; a cell "=1+1" appears as text. 6. Clear data: report empty; inspect DOM for leftover ticket text. 7. Keyboard only: Tab to upload button, Enter opens picker. 8. Network tab during import: no requests. 9. Mobile width 375 px; print preview. 10. Semicolon-delimited file.

## 6. Known issues / risks
Items in section 4; SLA misses count response and resolution separately (relabelled, not changed); timestamps without offset use browser local time.
