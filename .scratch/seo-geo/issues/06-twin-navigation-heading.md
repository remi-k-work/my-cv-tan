# 06 — Rename the twin navigation heading

Status: resolved
Type: task
Decision: Q14

## Work

1. In `src/features/markdown/domain/twin-nav.ts`, change the shared heading from
   `Pages` to `Related documents`. The section contains sibling page twins plus
   `llms.txt`, which is a document, not a page.
2. Update the pinned expectations in:
   - `src/features/__tests__/seo-copy-characterization.test.ts`
   - `src/features/markdown/services/__tests__/handlers.test.ts`
   - `src/features/markdown/domain/__tests__/twin-nav.test.ts`
   - `src/features/markdown/domain/__tests__/twins.test.ts` (comment)
3. Leave the `llms.txt` `## Pages` section alone: it lists pages, not twins.

## Acceptance

- Every static and detail twin closes with `## Related documents`.
- `llms.txt` still has `## Pages`.
- `npm run gt:check` clean (the heading is Markdown copy, not a `msg` source, so
  no dictionary change is expected).

## Comments

Applied. Every static and detail twin now closes with `## Related documents`;
`llms.txt` keeps `## Pages`. The dictionaries are unchanged.
