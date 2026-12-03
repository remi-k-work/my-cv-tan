# SEO/GEO audit & optimization pass

Status: in progress
Scope: the four SEO/GEO features (`document-head`, `jsonld`, `markdown`, `discovery`),
the `src/domain` and `src/lib` modules only they use, the SEO route/loader wiring, and
their tests. React UI, captcha, contact-me, modals, typewriter, motion, and RPC are out
of scope.

This pass follows the completed `seo-geo`, `seo-geo-optimization`, `seo-geo-simplification`
and `seo-geo-deep-pass` specs. It is a fresh audit on top of that state: same semantic
freeze, same ADRs (0001–0005 all still hold; no boundary moves, so no new ADR).

## 1. Objective

Remove what the audit found dead or redundant, rename identifiers so they speak the
glossary's language, dissolve one 31-line helper module into the two modules that own
each concern, split the two-valued `cite` flag and the `employment` boolean into named
variants, and delete or merge the tests that assert one thing twice — without changing a
single published byte.

## 2. Contract

- **Semantic freeze.** Same URLs, tags, values, headers, JSON-LD, Markdown, robots,
  sitemap and llms bytes. The recorded limitations stay recorded (date-less
  `EmployeeRole`, Googlebot's English-only view of negotiated HTML).
- ADR-0001/0002 (negotiation and English-only machine surfaces), ADR-0003/0004 (services
  own effects; Effect where a value is composed, plain TS where it is read) and
  ADR-0005 (family services, no path registry) are unchanged.
- `machine-readable-identity.test.ts`, `localization-enforcement.test.ts`,
  `translation-coverage.test.ts`, `discovery-documents.test.ts`, `-surfaces.test.ts` and
  `document-head.test.ts` are not weakened; every deleted assertion has one surviving
  canonical owner, verified by reading the code first (CODING_STANDARDS.md).
- Baseline before this pass: 38 test files / 271 tests; `test`, `type-check`, `lint`,
  `gt:check` green.

## 3. Findings (audit)

1. `Translations.translateFor` is on the public service shape but has no caller outside
   the service itself — dead surface area.
2. `jsonld/__tests__/fixtures.ts` exports `nodesOf` (no caller anywhere) and `documentOf`
   (only its own module); `readers.ts` exports `metaTagsOf` (only `metaOf` uses it).
3. `markdown/domain/helpers.ts` mixes three unrelated concerns: URL decoding
   (`slugFromMdPathname`, `documentName` — both belong with the URL math in
   `src/domain/urls.ts`) and frontmatter building (`optionalFacts` — belongs with
   `twinDocument` in `format.ts`).
4. `experienceListing(experience, { cite })` is a boolean-trap options bag; every call
   site wants exactly one of the two lines the glossary's **Experience listing** already
   names (Twin line vs AI-index line).
5. `jsonld` `experienceNode({ employment: boolean })` is another boolean flag where the
   glossary's **Experience kind** is the real concept.
6. `Data`'s pure `localizedExperienceAsset` projection lives inside the service module
   and is exported only for its test — a pure helper in a service file (ADR-0004 layout
   puts pure helpers in `domain/`).
7. `DiscoveryDocuments`' private `discoveryDocument` helper takes the
   `requiredExperienceList` accessor as an argument although it is already in scope at
   both call sites.
8. `loaders/pages.ts` passes `{ concurrency: "unbounded" }` to three `Effect.all` calls
   over synchronous dataset reads — boilerplate with no effect.
9. `page-graphs.test.ts` asserts the education graph twice (two near-identical `it`s with
   the same input and the same assertions) and the empty-school-list case twice; it also
   re-implements the shared `nodeOf` reader as a local `findByType`. `sitemap.test.ts`
   asserts the home `<loc>` twice.

## 4. Decisions

| ID | Decision |
| --- | --- |
| Q1 | Semantic freeze; no published value changes. |
| Q2 | `Translations` exposes only `localizerFor`; the cache lookup stays private. |
| Q3 | Test-only fixtures `nodesOf` deleted, `documentOf`/`metaTagsOf` unexported. |
| Q4 | `slugFromTwinUrl` and `urlPathname` move to `src/domain/urls.ts`; `optionalFacts` moves to `format.ts`; `markdown/domain/helpers.ts` is deleted and its tests merge into `domain/__tests__/urls.test.ts`. No `msg()` moves, so dictionaries stay byte-identical. |
| Q5 | `experienceListing` splits into `twinListing` / `indexListing` sharing one private facts projection. |
| Q6 | `experienceNode` takes `kind: "employment" \| "portfolio"` instead of a boolean. |
| Q7 | `localizedExperienceAsset` + `LocalizedAsset` move to `features/data/domain/assets.ts`; their tests move to `domain/__tests__/assets.test.ts`. |
| Q8 | `discoveryDocument` becomes a closure over `requiredExperienceList`; no parameter. |
| Q9 | Drop `{ concurrency: "unbounded" }` from the three page loaders (synchronous reads). |
| Q10 | Test consolidation: merge the duplicated education/empty-list `it`s in `page-graphs.test.ts` (keeping every distinct assertion, using the shared `nodeOf`), merge the duplicated home-`<loc>` assertions in `sitemap.test.ts`, move the twin-slug decoder tests into `urls.test.ts` and delete `request.test.ts`. |
| Q11 | Glossary gains **Machine document** (the shared HTTP envelope vocabulary of `lib/http.ts`) and drops the `twinPath` identifier from **Twin**. |
| Q12 | Gates per phase: `npm test`, `npm run type-check`, `npm run lint`; `npm run gt:check` at the end. |

## 5. Verification result

- Baseline before this pass: 38 test files / 271 tests; `test`, `type-check`, `lint`, `gt:check` green.
- Final: 38 test files / 265 tests; `test`, `type-check`, `lint`, `gt:check` all green.
  The six removed `it`s were verified duplicates: two education-graph tests and two
  empty-school-list tests in `page-graphs.test.ts` asserted the same builder with the same
  input (merged, every distinct assertion kept), the four subpage page-node-pair `it`s
  became one table over `subpagePairs`, and the sitemap home-`<loc>` test merged into the
  per-static-page uniqueness test. `request.test.ts` moved into `domain/__tests__/urls.test.ts`
  beside the codec it tests; the `localizedExperienceAsset` block moved to
  `data/domain/__tests__/assets.test.ts` beside the module it tests.
- Semantic freeze proven, not assumed: the local-only `__baseline-diff.test.ts` (git-ignored,
  compares against `.scratch/seo-geo-deep-pass/baseline/`) passes — all 14 heads (7 × EN/PL),
  sitemap (full and empty), llms.txt (full, empty, unavailable), robots.txt and all 7 Twins
  are byte-identical to before this pass.
- `gt:check` green with zero dictionary changes: no file containing `msg()` moved.
- Files touched: 22 modified, 2 deleted (`markdown/domain/helpers.ts`,
  `markdown/services/__tests__/request.test.ts`), 2 added (`data/domain/assets.ts` and its
  test), plus this spec.
