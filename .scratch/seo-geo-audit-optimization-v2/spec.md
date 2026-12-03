# SEO/GEO audit & optimization v2

Status: complete
Scope: the four SEO/GEO features (`document-head`, `jsonld`, `markdown`, `discovery`),
the `src/domain` and `src/lib` modules only they use, the SEO route/loader wiring, and
their tests. React UI, captcha, contact-me, modals, typewriter, motion, and RPC are out
of scope.

This is a fresh audit on top of `seo-geo`, `seo-geo-optimization`, `seo-geo-simplification`,
`seo-geo-deep-pass` and `seo-geo-audit-optimization`. Same semantic freeze, same ADRs
(0001–0005 all still hold; no boundary moves, so no new ADR).

## 1. Objective

Two independent read-only audits (production dead code / redundancy, and test
duplication / tautology) and a focused "reinvented Effect" scan found the surface
already deep after five passes. This pass removes the few genuinely redundant test
assertions, merges the test clusters that assert the same property twice, fixes the one
vocabulary/doc drift, and records what was examined and deliberately left alone —
without changing a single published byte.

## 2. Contract

- **Semantic freeze.** Same URLs, tags, values, headers, JSON-LD, Markdown, robots,
  sitemap and llms bytes. The recorded limitations stay recorded (date-less
  `EmployeeRole`, Googlebot's English-only view of negotiated HTML).
- ADR-0001/0002 (negotiation and English-only machine surfaces), ADR-0003/0004 (services
  own effects; Effect where a value is composed, plain TS where it is read) and ADR-0005
  (family services, no path registry) are unchanged.
- `machine-readable-identity.test.ts`, `localization-enforcement.test.ts`,
  `translation-coverage.test.ts`, `discovery-documents.test.ts`, `-surfaces.test.ts` and
  `document-head.test.ts` are not weakened; every deleted assertion has one surviving
  canonical owner, verified by reading the code first.
- Baseline before this pass: 38 test files / 265 tests; `test`, `type-check`, `lint`,
  `gt:check` green.

## 3. Findings (audit)

Nothing in the production code is dead, duplicated, unreachable, or stale-commented:

1. The three "dead exports" a scan reported (`RuntimeAtom`, `documentRoute`,
   `ServerServices`) all have real importers; the report was wrong.
2. `jsonld/nodes.ts`'s `nonEmptyItems` / `nonEmptyOrUndefined` / `keywordsText` are the
   only "reinvented Effect" candidate, and inlining them would *duplicate* a named helper
   used twice — it fails the "better code, not more Effect calls" bar.
3. `DateTime` is a no-op: the surface deliberately carries no dates.
4. `document-head/domain/constants.ts` and `run-head.server.ts` look like tiny wrappers,
   but the first is the head's own constants and the second is a real server-only/client
   bundle boundary, not a wrapper.
5. Test redundancy is small: one strict-subset block, one out-of-place duplicate block,
   and eight clusters that assert one property across two or three `it`s.

## 4. Decisions

| ID | Decision |
| --- | --- |
| Q1 | Semantic freeze; no published value changes. |
| Q2 | Build on the committed prior audit (`84ec59d`); audit forward from HEAD. |
| Q3 | Keep ADR-0003/0004 boundary; no new service, no pure builder converted to a service. |
| Q4 | Idiomatic Effect where it improves the code; prefer existing Effect modules over custom helpers; "better code, not more Effect calls". No change is justified here. |
| Q5 | Test-removal bar: delete/merge only with a named surviving owner; never weaken the cross-surface/enforcement suites. |
| Q6 | Spec-first, current branch, small atomic commits, gates per phase. |
| Q7 | Apply domain-modeling inline; rename to glossary; ADR only for a real trade-off (none here). |
| Q8 | Small, high-confidence pass; let the evidence set the ceiling. |
| Q9 | Test cull: delete 2 strict-subset tests and 1 out-of-place duplicate block, merge 8 clusters (assertions kept). |
| Q10 | Fix ADR-0005 (`catalogueDocument` → `discoveryDocument`) and add **Discovery entry** to the glossary. |
| Q11 | Leave `document-head/domain/constants.ts`, `run-head.server.ts`, and every Effect-idiom site as-is; record them as examined-and-kept. |

## 5. Work items

### Test cull (Q9)

Delete, each with a surviving owner:

- `features/__tests__/localization-enforcement.test.ts` — the
  `"the error heads are localized too, and publish no structured data"` `it`; owner
  `document-head/domain/__tests__/head.test.ts` (`the two error heads are localized and
  publish no structured data`, which also pins `NOINDEX_FOLLOW`, the branded title, the
  description and the canonical).
- `features/discovery/domain/__tests__/sitemap.test.ts` — `"sitemap lists every
  advertised downloadable document"`; owner `features/__tests__/machine-readable-identity.test.ts`
  (`every advertised download is published by the sitemap, the AI index and the education
  twin alike`, which checks the same prefix plus the other two surfaces and the count).

Merge to one `it` each, keeping every assertion:

- `sitemap.test.ts` slug-encoding pair → one table.
- `sitemap.test.ts` dedupe pair → one.
- `format.test.ts` `mdQuote` trio → one table.
- `format.test.ts` `mdIndexEntry` trio → one table.
- `format.test.ts` `mdLink` quartet → one table.
- `twins.test.ts` education/contact facts → one `it` over the education and contact
  twins, absorbing the out-of-place `missing = contactTwin()` block from the education
  test.
- `page-graphs.test.ts` empty-education `it` → into the subpage-pair `it`.
- the two machine-document HEAD `it`s (`discovery-documents.test.ts` +
  `document-routes.test.ts`) → one cross-feature `it` over all seven documents.

The sitemap slug pair is the one cluster that became a data-driven table; the others
landed as sequential assertions inside a single `it`. The property the merge was after —
one `it` per cluster, every assertion kept — holds either way.

### Vocabulary (Q10)

- `docs/adr/0005-machine-documents-keep-family-services.md`: `catalogueDocument` →
  `discoveryDocument` (both occurrences).
- `GLOSSARY.md`: add **Discovery entry**.

## 6. Verification

- Baseline before this pass: 38 test files / 265 tests; `test`, `type-check`, `lint`,
  `gt:check` green.
- Semantic freeze proven: the local-only `__baseline-diff.test.ts` (git-ignored, compares
  against `.scratch/seo-geo-deep-pass/baseline/`) passes after the pass.

## 7. Verification result

- Baseline before this pass: 38 test files / 265 tests; `test`, `type-check`, `lint`,
  `gt:check` green.
- Final: 38 test files / 251 tests; `test`, `type-check`, `lint`, `gt:check` all green.
  Fourteen `it`s were removed: two deleted as strict subsets (the error-head
  localization block and the sitemap download list), and twelve folded into a surviving
  cluster, keeping every assertion — the `mdQuote`/`mdHeading`/blank quartet (4→2), the
  three `mdIndexEntry` `it`s (3→1), the four `mdLink` `it`s (4→1), the two sitemap
  slug-encoding `it`s (2→1), the two sitemap dedupe `it`s (2→1), the education/contact
  twin `it`s (2→1, which also absorbed the out-of-place duplicate block), the
  empty-education `it` into the subpage-pair `it` (1→0), and the two machine-document
  HEAD `it`s into one over all seven documents (2→1).
- Semantic freeze proven, not assumed: the local-only `__baseline-diff.test.ts`
  (compares against `.scratch/seo-geo-deep-pass/baseline/`) passes — all 14 heads
  (7 × EN/PL), sitemap (full and empty), llms.txt (full, empty, unavailable), robots.txt
  and all 7 Twins are byte-identical to before this pass.
- `gt:check` green with zero dictionary changes: no file containing `msg()` moved.
- Vocabulary: `docs/adr/0005-machine-documents-keep-family-services.md` now names
  `discoveryDocument`; `GLOSSARY.md` gains **Discovery entry**.
- Examined and deliberately left alone: `document-head/domain/constants.ts` (the head's
  own constants), `run-head.server.ts` (a real server-only/client bundle boundary, not a
  wrapper), `jsonld/nodes.ts`'s non-empty helpers (inlining would duplicate a named
  helper), and every Effect-idiom site.
- Files touched: 7 test files, `GLOSSARY.md`, `docs/adr/0005-...md`, plus this spec.

## 8. Review (two-axis)

A standards/spec review of `84ec59d...HEAD` found no correctness defect and no lost
assertion: the freeze holds, and every culled assertion has a surviving owner. Follow-ups:

- Corrected in this record: the status, the §2 citation (the "named surviving owner"
  rule is not in `CODING_STANDARDS.md`), the §5/§7 deletion-count mismatch, the false
  surviving-owner claim for the `missing = contactTwin()` block — its unique
  `## Channels` assertion survives in the merged twin test, the rest duplicated the
  contact test — and the merged twin test's name.
- Examined and deliberately left alone (pre-existing, predates `84ec59d`): the
  `sitemap.test.ts` slug-encoding name claims a cross-surface comparison it does not
  make, and the twins Channels-line comment claims contact-`<head>` parity while
  hardcoding the URL. Both are `CODING_STANDARDS.md` rule (b) over-claims; fixing them
  means making those tests read the other surface, which is a new change, not a cleanup
  of this frozen pass.
