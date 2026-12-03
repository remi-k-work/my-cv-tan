# 05 — Head merge, test consolidation, verification

Type: task
Status: resolved
Phase: 5

## Task

Merge the two head builders, table-drive the remaining oversized tests, regenerate the
GT dictionaries if the move reorders them, and prove the pass published the same
bytes.

## Steps

1. Merge `page-head.ts` + `route-heads.ts` → `document-head/domain/head.ts`:
   - keep one `PageHead` assembly path;
   - `emptyHead` becomes internal; `errorHead` stays internal;
   - export the content builders (`experienceHead`, `homeHead`, `educationHead`,
     `contactHead`) and the route resolvers (`rootHead`, `routeHead`,
     `unavailableHead`, `notFoundHead`).
2. Update imports in `document-head/services/document-head.ts`, `routes/-{$slug}.tsx`,
   `routes/education.tsx`, `routes/contact.tsx`, `machine-readable-identity.test.ts`,
   `page-head.test.ts`, and `head.test.ts`.
3. Merge `page-head.test.ts` into `head.test.ts`:
   - table-drive the per-page content cases (title, description, robots, canonical,
     Twin link, `og:type`, article section, image);
   - keep the absence tests (no dates, no keyword meta, no `ItemList`), the image-alt
     test, and the `</script>` escape test;
   - keep the route-outcome and `headLanguage` cases.
4. Table-drive `twins.test.ts`:
   - group the static twins (home, education, contact) into one table of frontmatter,
     H1, sections, and sibling links;
   - keep the experience-twin edge cases (no links, no optional content, fixed
     labels, dedupe, whitespace normalization) and the dead-end/404 cases.
5. Review the audit’s delete candidates against their surviving owners. Delete only a
   test whose entire assertion set is owned elsewhere. Keep `format.test.ts`,
   `gt-translations.test.ts`, `document-head.test.ts`, and every 404/503/HEAD path.
6. Run `npm run gt:generate`. If the head move reorders `src/_gt/*.json`, commit the
   reorder and record it; no `msg()` source string is added, removed, or edited.
7. Diff the phase-1 baseline against the final output. Any difference is a failure
   unless it is an approved, recorded signal change.
8. Manual wire spot-check against the local Vite server: EN/PL home, one detail page,
   one 404, `sitemap.xml`, `llms.txt`, `index.md`, one experience `.md`, `robots.txt`,
   plus `Link`, `Content-Language`, `Vary`, and `Cache-Control` on each.
9. Fill the spec’s verification section with final counts and the spot-check result.

## Acceptance

- All published output matches the phase-1 baseline.
- `npm test`, `npm run type-check`, `npm run lint`, `npm run gt:check` green.
- No `page-head.ts` or `route-heads.ts` import remains.
- The glossary has no **Catalogue**, no page image in **Page identity**, and no
  JSON-LD as a separate **Surface**.
- The manual wire spot-check is recorded.

## Comments

- `page-head.ts` and `route-heads.ts` are now `document-head/domain/head.ts`, one module
  in three labelled sections (content builders, error fallbacks, root and route
  resolvers). Imports updated in the service, three routes, the cross-surface tests and
  the two head test files.
- `page-head.test.ts` merged into `head.test.ts`; the per-page content cases are one
  table over the five page kinds. `twins.test.ts`'s three static-twin tests are one
  table. Every assertion was carried over; two table rows were corrected (education has
  3 sections, contact has 2, not 2 and 1).
- `gt:generate` produced no dictionary reorder: the head move caused no `msg()` rescan
  change, so `src/_gt` is byte-unchanged. No `msg()` source string was added, removed or
  edited.
- Phase-1 baseline diff is byte-identical: 7 heads × EN/PL, full/empty sitemap and
  llms, robots, and 7 twins.
- `gt-translations.test.ts` stayed: it is the only test of `Translations` per-language
  memoization, which `translation-coverage.test.ts` does not cover.
- Final: 38 files / 271 tests; `type-check`, `lint`, `gt:check` green.
