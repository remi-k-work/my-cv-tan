# SEO/GEO simplification

Status: implemented (Q1–Q23 answered); all phases landed
Scope: the four SEO/GEO features (`document-head`, `jsonld`, `markdown`, `discovery`),
the `src/domain` and `src/lib` modules only they use, and the SEO route wiring.

This pass follows the completed `.scratch/seo-geo/` and
`.scratch/seo-geo-optimization/` specs. Those passes fixed factual defects and then
removed the first layer of redundancy; this one takes the internal quality of the same
surface further without changing what the site publishes.

## 1. Objective

Remove the boilerplate, dead generality and redundant abstractions that survived two
earlier passes, name things by what they are, and consolidate a test suite that had
grown larger than the modules it guards — while keeping every public SEO/GEO value
byte-identical.

## 2. Contract

- **Semantic freeze.** Same URLs, tags, values and headers. Tag order and internal-only
  fields may change; no new or removed signals. The two limitations recorded by the
  previous passes stay recorded and unfixed here: the date-less `EmployeeRole` edge
  (seo-geo F6) and Googlebot's English-only view of negotiated HTML (seo-geo F8).
- One URL per page; language is negotiated, never addressed (ADR-0001).
- Markdown twins, `llms.txt`, `sitemap.xml` and `robots.txt` remain fixed English
  source documents with `Content-Language: en` and no `Vary` (ADR-0002).
- HTML and JSON-LD remain localized.
- `machine-readable-identity.test.ts` and `localization-enforcement.test.ts` are not
  weakened; every deleted assertion has one surviving canonical owner.

## 3. What this pass found

Two earlier findings were corrected during design, and are recorded here so the
mistake is not repeated:

- **The "double dataset read" was not duplicated work.** `Datasets.experienceList`
  returns a fresh `Effect` description per call, and `sitemap.xml` / `llms.txt` are
  served by different routes, so no runtime read is repeated. Only the *shape* of the
  two pipelines is duplicated, and only that is simplified.
- **A planned test deletion was withdrawn.** `lib/__tests__/http.test.ts` looked
  redundant against the route-level header test in `-seo-geo.test.ts`, but it alone
  pins three invariants: the seven-key response shape, the
  `documentHeaders(language, robots)` override, and the en/pl key-parity check.

## 4. Decisions

| ID | Decision |
| --- | --- |
| Q1 | Semantic freeze; no published value changes. |
| Q2 | Delete anything not load-bearing for the published output or a distinct failure mode. |
| Q3 | Scope: the four SEO features plus the `src/domain` and `src/lib` modules only they use. |
| Q4 | Keep the four features; flatten `domain/` + `services/` nesting. |
| Q5 | ADR-0003 holds: services own dependencies, failure recovery and I/O; projections stay pure. No new service. |
| Q6 | Vocabulary is in scope. |
| Q7 | Keep tests that protect a failure mode or a wire/cross-surface contract; delete the rest. |
| Q8 | New scratch spec plus numbered phase issues; ADR only if a boundary moves; one green commit per phase. |
| Q9 | Relax the Effect-idiom rule: Effect where a value is composed; plain TypeScript for a lookup or fallback. |
| Q10 | Build a route-config factory so the seven machine routes are one call each; delete the GET/HEAD sameness test it makes structural. |
| Q11 | Adopt the `experience/domain` convention: `constants.ts`, `models.ts`, `helpers.ts`, plus role-named builders. |
| Q12 | `AI_DISCOVERY_*` → `AI_INDEX_*`; `catalogue.ts` → `index-entries.ts`; `IndexEntry` → `AIIndexEntry`. Glossary gains Experience, Employment, Portfolio project; existing entries drop file paths and type names. |
| Q13 | Legacy `/exp/*` redirect routes: out of scope, untouched. |
| Q14 | Concrete test deletion set (see §6). |
| Q15 | Five phases, one green commit per phase. |
| Q16 | ADR-0004 records the Effect-idiom boundary and the per-feature file convention. No ADR for the route factory. |
| Q17 | Private helper inside `DiscoveryDocuments` removes the sitemap/llms parallel chain. |
| Q18 | One `{ entry, read, build }` record per page replaces the two parallel `PagePath` maps. |
| Q19 | `experienceLines` → `twinLines`/`indexLines`; `Document`/`DocumentBody` → `TwinHandler`/`TwinBody`; `documentName` collapses. |
| Q20 | `src/domain` stays flat; add `src/domain/helpers.ts` for `inlineText`. |
| Q21 | `__tests__/` subfolder convention stays. |
| Q22 | `http.test.ts` and `document-head.test.ts` are kept, not deleted. |
| Q23 | One manual wire spot-check at the end; per-phase gates stay `test` + `type-check` + `lint`. |

## 5. Phases

1. **Dead weight and route factory** — delete `TwinOptions.includeNavigation`,
   `page-documents.test.ts`, the duplicated `it` blocks, and the GET/HEAD sameness
   test; add the route-config factory and collapse the seven machine routes.
2. **Vocabulary** — the `AI_INDEX_*`, `index-entries` and `AIIndexEntry` renames, plus
   the `twinLines`/`indexLines`, `TwinHandler`/`TwinBody` and `documentName` changes.
3. **Effect ceremony** — collapse the `routeHead`/`headLanguage`/
   `isIndexableMatchChain` lookup chains; private discovery helper.
4. **Feature reorganisation** — flatten the nesting, adopt the file convention, merge
   the two `PagePath` maps, fold the sub-20-line modules, add
   `src/domain/helpers.ts`.
5. **Tests and docs** — escape+format and twins+detail-twin merges, table-driven
   `route-head`, `page-head` trims, GLOSSARY.md restated, ADR-0004.

## 6. Test changes

Delete:

- `markdown/domain/__tests__/page-documents.test.ts` — one `it` over a three-line
  dispatcher table; the map merge makes dispatch structural.
- The duplicated `it` blocks in `machine-readable-identity.test.ts:239`,
  `discovery-documents.test.ts:88` and `document-routes.test.ts:159` — three
  assertions of one advertised-twin-URL round-trip; keep the cross-surface owner.
- The duplicated `it` in `markdown-responses.test.ts:106` — covered by
  `markdown/services/__tests__/markdown.test.ts:49`.
- The GET/HEAD sameness test in `-seo-geo.test.ts:217` — enforced structurally by the
  route factory.

Merge:

- `escape.test.ts` + `format.test.ts` → `escape.test.ts`. Both assert `escapeMd`,
  `escapeMdInline`, `mdLink` destinations and frontmatter YAML safety.
- `twins.test.ts` + `detail-twin.test.ts` → `detail-twin.test.ts`, after the static
  twins and the experience twin converge on one builder shape.

Table-drive:

- `route-head.test.ts`'s eleven `it`s over six match-chain states → one table.

Trim:

- `page-head.test.ts`'s social-card `it`s (owned by `social.test.ts`) and its per-page
  JSON-LD `it`s (owned by `page-graphs.test.ts`), keeping the head's own assembly
  assertions.

Keep, against earlier plans to delete them:

- `lib/__tests__/http.test.ts` — see §3.
- `document-head.test.ts` — the only test of the merged root+leaf document and of the
  not-found head/twin cross-surface story.

## 7. Out of scope

New schema types, new artifacts, URL changes, `hreflang`, `/pl/` URLs, sitemap
`lastmod`, the legacy `/exp/*` redirect routes, the other six features, deployment,
on-page rewrites, and the two strategic limitations recorded by the previous passes.

## 8. Acceptance

- `npm test`, `npm run type-check` and `npm run lint` green after every phase.
- `npm run gt:check` green at the end. **Expected deviation from the earlier passes' wording:** the committed dictionaries are *not* byte-identical — flattening the feature folders changed the order GT scans sources in, so one existing entry (`bdf6da4f0f740040`, the social card alt) moved position in both `en.json` and `pl.json`. No `msg()` source string was added, removed or edited, every translation is unchanged, and GT resolves by hash, so the published copy is byte-identical. Recorded here rather than quietly accepted.
- One manual wire spot-check at the end (EN/PL home, one detail page, one 404,
  `sitemap.xml`, `llms.txt`, `index.md`, one experience `.md`, `robots.txt`, plus the
  `Link`, `Content-Language`, `Vary` and `Cache-Control` headers on each), recorded
  below.

### Verification result

_Baseline before this pass: 56 test files / 375 tests green; `type-check` clean;
`lint` clean; `gt:check` clean. SEO/GEO surface: 63 source files / 2,619 lines,
41 test files / 4,973 lines, 275 assertions._

- Phase 1 — 55 files / 370 tests; `type-check`, `lint` green. Deletions: `page-documents.test.ts`, four duplicated `it` blocks, the GET/HEAD sameness test.
- Phase 2 — 55 files / 370 tests; `type-check`, `lint`, `gt:check` green. `AI_INDEX_*`, `index-entries.ts`, `AIIndexEntry`, `twinLines`/`indexLines`, `TwinHandler`/`TwinBody`, `documentName`; glossary restated.
- Phase 3 — 55 files / 370 tests; `type-check`, `lint` green. `route-head.test.ts` passed unmodified, including the `routeHead`/`headRobots` parity case.
- Phase 4 — 55 files / 370 tests; `type-check`, `lint`, `gt:check` green. Four features flattened; one page-twin record; `src/domain/helpers.ts`; `discovery/constants.ts`.
- Phase 5 — 52 files / 348 tests; `type-check`, `lint`, `gt:check` green. Final surface: 60 source files / 3,125 lines, 37 test files / 5,253 lines, 248 assertions.

**Honest accounting.** Files and assertions both fell (surface −3 source, −4
test files; 275 → 248 assertions; overall suite 375 → 348 tests), but test
*lines* rose from 4,973 to 5,253. Merging four test files into two preserved
their assertions and their explanatory comments, and the merged files carry
module-level headers the split files never had. The reduction is in duplicated
assertions and in the number of places a reader must look, not in raw line
count — and a pass that aimed at line count alone would have achieved it by
deleting the comments.

Two planned test merges were reversed after reading the code rather than the
titles: `routeHead`'s error/pending cases look identical in their `it` names
but assert different heads (one fail-closed unavailable head, one root-owned
empty head), and `routeHead`'s notFound/pending suppression pair likewise. Both
were restored as separate cases with the difference stated in a comment.

- Manual wire spot-check: 20/20 checks passed against the local Vite dev server
  (`localhost:5173`), 2026-12-01.
  - Machine documents: `robots.txt`, `sitemap.xml`, `llms.txt`, `index.md`,
    `education.md`, `contact.md`, `benefit-finance.md` all 200 with the
    documented envelope — `Content-Language: en`, `Content-Location`, `Link`,
    `X-Robots-Tag`, `Cache-Control: public, max-age=3600, stale-while-revalidate=86400`
    for the twins and the two indexes.
  - `llms.txt` publishes no self-referential `Link`; the twins publish
    `rel="canonical"` to the HTML page plus the AI-index advertisement.
  - HTML: `/`, `/education`, `/contact` and `/benefit-finance` each publish one
    canonical, one `text/markdown` alternate, exactly one `application/ld+json`
    block, `Vary: Cookie, Accept-Language` and `Cache-Control: private, no-cache`.
  - Negotiation: `Accept-Language: pl` yields `Content-Language: pl`,
    `<html lang="pl">`, `og:locale=pl_PL`, `inLanguage=pl` and Polish copy, while
    the canonical URL is unchanged.
  - English-only guarantee: `benefit-finance.md` requested with
    `Accept-Language: pl` still returns `Content-Language: en` and English
    frontmatter naming the HTML canonical.
  - 404: status 404 with `noindex, follow`, no canonical, no Markdown alternate
    and no JSON-LD.
  - Dev-server note: the local Vite dev server adds `Vary: Origin` to machine
    responses, and that header is visible above. It is a CORS artifact, not locale
    negotiation; the application envelope adds no locale `Vary` and the unit
    tests pin that.

## 9. Issues

| File | Phase | Status |
| --- | --- | --- |
| `issues/01-dead-weight-and-route-factory.md` | 1 | resolved |
| `issues/02-vocabulary.md` | 2 | resolved |
| `issues/03-effect-ceremony.md` | 3 | resolved |
| `issues/04-feature-reorganisation.md` | 4 | resolved |
| `issues/05-tests-and-docs.md` | 5 | resolved |
