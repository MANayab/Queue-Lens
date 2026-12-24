# QueueLens Test Report

Last updated: 2026-12-24. Applies to branch `feat/next-build`, including the Roadmap C accessibility changes. Statements below are limited to evidence the project owner supplied or that can be read from the repository.

## 1. Previously confirmed manual tests

Live deployment, synthetic CSV of 22 records: 20 valid, 1 needs review (row 22, QL-1021, invalid created timestamp), 1 excluded duplicate (row 23, QL-1001); 21 tickets displayed.

Observed (reference-time dependent): total 21, open 13, resolved 8, compliance 30.6%, SLA misses 25, avg first response 7.6 h, median 2.5 h, avg resolution 39.3 h, median 30.2 h, unassigned open 2.

Also confirmed manually: filters update results; Export CSV opens in Microsoft Excel; Clear data removes the report from the interface.

## 2. Automated tests

Command:

`npm test`

The command runs:

`node --test tests/engine.test.js tests/dom.test.js`

### Roadmap B baseline

Previously owner-reported result on a local Windows machine, Node v26.7.0, npm 11.19.0, jsdom 30.1.3: **19 tests, 19 passed, 0 failed** (13 engine and 6 DOM).

### Roadmap C result

Owner-run result on the local Windows machine: **23 tests, 23 passed, 0 failed**.

- 13 engine tests.
- 10 DOM tests, including the four new Roadmap C regression tests.

The supplied test output included successful checks for:
- Table captions, scoped column headers and row headers.
- Static polite count-only live-region announcements for filtering and search.
- Clear data emptying the live region, ticket count and reference time, and cancelling pending announcements.
- Contrast thresholds measured from colours declared in `style.css`.

The owner supplied successful `node --check` results for `app.js` and `tests/dom.test.js`.

### Test coverage and limitations

The DOM tests use jsdom and exercise the real application files. jsdom is not a real browser; browser layout, actual assistive-technology speech and cross-browser rendering are not established by these automated tests.

## 3. Roadmap C contrast measurements

The owner supplied the following measured before-and-after values:

| Pair | Before | After | Threshold |
|---|---:|---:|---:|
| Primary button text on button background | 3.68:1 | 5.17:1 | 4.5:1 |
| Control border on input background | 1.41:1 | 3.43:1 | 3.0:1 |
| Control border on card background | 1.33:1 | 3.22:1 | 3.0:1 |
| Placeholder text on input background | No explicit stylesheet colour reported | 8.24:1 | 4.5:1 |

The resulting CSS values reported by the owner:
- Primary button background: `#2563eb`.
- Control border: `#5a6c92`.
- Placeholder text: `#9fb0d0`.

The contrast regression test parses colours from `style.css` and passed in the owner-run 23-test suite.

These measurements cover the listed colour pairs only. They are not a claim of full WCAG conformance or a complete accessibility audit.

## 4. Manual browser verification

The owner reported that all five browser checks worked after opening the application locally:

1. Ticket IDs in the table appeared as normal text, not grey or sticky.
2. Keyboard navigation showed focus rings on buttons and filters.
3. Primary buttons appeared darker blue and filter borders were clearly visible.
4. Filtering updated results, and a search for `zzz` displayed the empty-state message.
5. The owner reported the overall browser checks as working.

The browser was checked manually by the owner. No independent browser session or screenshot evidence is included in this report.

Windows Narrator / screen-reader speech verification was not reported as performed.

## 5. Continuous integration

Workflow `.github/workflows/deploy.yml`: `test` job on pushes to `main` and pull requests; `deploy` job only on pushes to `main` after `test` passes.

- Workflow reviewed locally (diff checked, YAML structure parsed).
- GitHub Actions result for the Draft pull request: **not recorded in this report yet.** Add the pull request link, head SHA, run URL and result here once verified.

## 6. Other checks performed

- `node --check` on `app.js` and `tests/dom.test.js`: owner-run pass.
- Earlier `node --check` on `app.js` and `engine.js`: owner-reported pass.
- Source search found no remaining `sx` in `app.js`.
- Earlier build: SVG files parsed as valid XML; ZIP extracted cleanly.

## 7. Not performed or not independently verified

- Windows Narrator / screen-reader testing.
- Cross-browser testing.
- Independent reproduction of the owner's local automated test run.
- GitHub Actions run for the Draft pull request (see section 5).
- Re-running the manual baseline (section 1) against the current build.
- Opening an export of this build in Excel.
- Browser Network-tab inspection.
- 50,000-row performance benchmark.
- Import-robustness cases (unclosed quote, ragged rows, empty, header-only, over 10 MB).
- Testing with real Zendesk/Freshdesk exports.
- Full accessibility audit or WCAG conformance assessment.

## 8. Manual regression checklist

1. Import the 22-row baseline CSV: 20 valid / 1 review / 1 excluded / 21 shown; rows 22 and 23 listed.
2. Confirm the sample report loads.
3. Change each filter and search: KPIs and tables update.
4. Edit an SLA target: statuses change.
5. Export CSV: opens in Excel, 13 columns, a cell `=1+1` appears as text.
6. Clear data: report empty, upload screen back.
7. Keyboard only: Tab to the upload button, Enter opens the picker, focus ring visible.
8. Network tab during an import: no requests.
9. Check 375 px width and print preview.
10. Test a semicolon-delimited file.

## 9. Known issues and risks

- Items in section 7 remain unverified.
- SLA misses count response and resolution outcomes separately (relabelled, not changed).
- Timestamps without an offset use the browser's local time zone.
- The ticket table shows the first 200 rows only.
- SLA target edits are not reset by Clear data (by code inspection; not tested).
