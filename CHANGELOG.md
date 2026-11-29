# Changelog

## Unreleased (recommended next version: v1.1.0 - new features and fixes, no breaking changes; no existing tags were inspected)
### Fixed
- ISO dates without time were parsed as UTC while dated times were local; now consistently local unless an offset is given.
- Invalid calendar dates (e.g. 31/02/2026) are rejected.
- Clear data now empties the report DOM and filter lists, not just hides them.
- Upload button is keyboard-focusable (was a label for a hidden input).
- Removed unverified claims that specific helpdesk exports "work".
### Added
- Semicolon/tab delimiter detection; engine.js (pure logic); unit tests; CI test step; skip link, focus styles, labelled SLA inputs, sticky header, mobile tweaks; logo.svg.
### Changed
- "SLA breaches / overdue" relabelled "SLA misses (response + resolution)"; calculation unchanged.
