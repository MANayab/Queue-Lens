# Changelog

## Unreleased (recommended next version: v1.1.0 - new features and fixes, no breaking changes; repository tags were not inspected)

### Fixed
- ISO dates without a time were parsed as UTC while dates with a time were local; now consistently local unless an offset is given.
- Impossible calendar dates (e.g. 31/02/2026) are rejected.
- Clear data now empties the report DOM and filter lists, not only hides them.
- The upload control is a keyboard-focusable button (was a label for a hidden input).
- Removed unverified claims that specific helpdesk exports "work".

### Added
- Semicolon and tab delimiter detection.
- `engine.js` holding the pure logic (parsing, validation, SLA, aging, CSV export), separated from `app.js`.
- Automated tests: 13 engine tests and 6 jsdom DOM tests (upload, filtering, export, hostile values, clear data, local-only resources).
- Dev-only dependency jsdom 30.1.3 (exact pin) with `package.json` and `package-lock.json`; nothing from it ships to the site.
- CI: separate `test` and `deploy` jobs; tests run on pushes to `main` and pull requests; deploy only after tests pass, only on pushes to `main`.
- Accessibility basics: skip link, visible focus outlines, labelled SLA inputs; sticky header and small-screen spacing; `logo.svg`.
- Documentation: README, docs/TEST_REPORT.md.

### Changed
- CSV export is built by `QL.ticketsToCSV` in `engine.js`; the single sanitizer also neutralizes formula markers after leading whitespace (defense in depth; the importer already trims fields).
- "SLA breaches / overdue" relabelled "SLA misses (response + resolution)"; the calculation is unchanged.
- New social preview image (`og-image.png`).
