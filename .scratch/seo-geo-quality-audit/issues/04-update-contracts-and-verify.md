# 04 — Update contracts and verify

Type: task
Status: complete
Phase: 4

## Task

Update the cross-surface assertion and golden Twin baselines for the static title alignment, regenerate translation dictionaries, run the agreed gates, and record the results.

## Checks

- `npm test`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check`
- `npm run build`

## Acceptance

- All checks pass.
- The semantic baseline still covers all 27 files, with only the expected static Twin H1 changes.
- Translation catalogues contain no unused heading messages and no missing translations.
- Parent spec records test counts and final results.

## Result

- Updated cross-surface assertions to compare escaped Twin headings against the English source title and keep the Polish-title leakage check meaningful.
- Added route-level rendering coverage that compares each actual static-route H1 with the Open Graph title produced by that route's head.
- Regenerated the semantic freeze: all 27 files compare successfully, with only the three static Twin H1 lines changed.
- Regenerated English and Polish catalogs; `gt:validate` found 99 entries and `gt:check` passed.
- Verification passed: all 176 tests in 37 files, type-check, lint, GT validation, GT consistency, build, and `git diff --check`.

