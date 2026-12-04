# 05 — Rename the two route tests

Type: task
Status: resolved
Phase: 5

## Task

Remove the duplicate test filename without merging the two contracts.

## Changes

- `src/features/markdown/services/__tests__/document-routes.test.ts` →
  `src/features/markdown/services/__tests__/twin-routes.test.ts`
- `src/features/discovery/services/__tests__/document-routes.test.ts` →
  `src/features/discovery/services/__tests__/discovery-routes.test.ts`

Do not change test content. Do not merge them into `-surfaces.test.ts`: that file owns
the HTML route surfaces, while these two own the machine-document family envelopes.
Do not move the cross-feature tests in `src/features/__tests__`.

## Acceptance

- Both renamed files are discovered by `npm test`.
- The suite remains 38 files / 192 tests.
- `npm test`, `npm run type-check`, `npm run lint`, and `npm run gt:check` green.
- One commit containing only the two renames.

## Comments

Renamed in `e0db273`. Both suites are still discovered and the count stayed 38 files /
192 tests.
