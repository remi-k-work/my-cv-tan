# 04 — Collapse the Markdown page catalogue

Status: resolved
Type: task
Decision: Q3, Q4

## Work

1. Collapse the double page-twin map: `PAGE_TWINS` in
   `src/features/markdown/services/pages.ts` and the `Markdown.page` map in
   `src/features/markdown/services/markdown.ts` currently build the same shape twice.
   Keep one exhaustive catalogue and let the service expose it directly.
2. Delete `src/features/markdown/services/handlers.ts` and bind the four Markdown routes
   directly to `documentRoute` + `Markdown`.
3. Update the Markdown handler tests to call the route handlers or the service, not the
   deleted re-export layer.

## Acceptance

- Every `.md` twin keeps its current bytes, headers and 404/503 behavior.
- `npm test` and `npm run type-check` green.

## Verification

Commit `d04c375`. `Markdown` now exposes `pages` (the catalogue) directly instead
of a `page(path)` selector; `services/handlers.ts` is deleted and the four Markdown
routes bind `documentRoute` to `Markdown`. 57 files / 394 tests green, `type-check`
and `lint` clean.
