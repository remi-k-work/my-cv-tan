# 02 — Focus contract tests

Type: task
Status: resolved

## Task

Remove duplicate and brittle tests only where a behavioral owner survives; strengthen route wiring coverage where the audit finds a gap.

## Result

Removed the semantic-freeze harness and 27 duplicated output fixtures, the regex/filesystem translator scan, and the isolated page-title test. Centralized shared machine-envelope assertions in `http.test.ts`. Kept service freshness/recovery, English-only output, identity, localization, escaping, failure, and HEAD/cookie behavior tests. Added all three discovery route bindings and retained education/contact JSON-LD route assertions. This explicitly supersedes the earlier permanent-snapshot decision; future output changes should update behavioral expectations only when the contract itself changes.
