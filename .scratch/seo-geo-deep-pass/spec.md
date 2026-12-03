# SEO/GEO deep pass: vocabulary, projections, and test consolidation

Status: implemented; all phases landed
Scope: the four SEO/GEO features (`document-head`, `jsonld`, `markdown`, `discovery`),
the `src/domain` and `src/lib` modules they own, the SEO route/loader wiring, and the
`experience` / `education` / `data` domain seams that feed them. React UI, captcha,
modals, typewriter, motion, and unrelated RPC are out of scope.

This pass follows the completed `.scratch/seo-geo-simplification/` pass. That pass
settled the service boundary, the role-named module convention, and the test policy.
This one retires a misleading vocabulary term, removes the last duplicated discovery
projection, aligns the Experience kind with the glossary, and consolidates the
remaining oversized tests without changing a published byte.

## 1. Objective

Remove the remaining dead weight and duplicated projections on the SEO/GEO path;
make the code speak the glossary's language; keep every **Effect** service that owns a
real lifecycle and every pure builder pure; and shrink the test suite by table-driving
repeated assertions rather than deleting coverage.

## 2. Contract

- **Semantic freeze.** Same URLs, status codes, headers, head tags and values, JSON-LD
  nodes and values, Markdown/robots/sitemap/llms bytes, and localized copy. Internal
  structure, names, and tag order may change only where no consumer-visible meaning
  changes. No new or removed signals.
- One URL per page; language is negotiated, never addressed (ADR-0001).
- Markdown twins, `llms.txt`, `sitemap.xml`, and `robots.txt` remain fixed English
  source documents with `Content-Language: en` and no `Vary` (ADR-0002).
- HTML and JSON-LD remain localized.
- `machine-readable-identity.test.ts`, `localization-enforcement.test.ts`,
  `translation-coverage.test.ts`, `discovery-documents.test.ts`, and
  `-surfaces.test.ts` are the contract. They are not weakened.
- Every deleted assertion has one surviving canonical owner, verified by reading the
  code before deleting.
- A real SEO defect found during the pass is recorded and raised separately, not
  folded into the cleanup.
- Baseline before this pass: 38 test files / 278 tests; `npm test`,
  `npm run type-check`, `npm run lint`, and `npm run gt:check` green.

## 3. What the audits got wrong

Two read-only audits seeded this pass. Checking them against the code changed the
plan:

- **The production audit's dead-export list is mostly already private.**
  `StaticPageType`, `StaticPageCopySource`, `StaticPageSettings`, the `nodes.ts` input
  interfaces, the `Data` decoders, `nonEmptyItems`, `POSTAL_ADDRESS`, and `homePlace`
  are already non-exported. The only genuinely unused export is
  `MachineDocumentKind`; `emptyHead` is exported but internal-only. Its "~100 lines of
  dead exports" is largely the cost of names that document the code.
- **The audit's service deletions reverse a settled decision.** The prior pass's Q5
  (ADR-0003/ADR-0004) says services own dependencies, failure recovery, and I/O;
  projections stay pure; no new service. `DocumentHead` is the isomorphic head
  resolver used by both `RuntimeServer` and `RuntimeClient`; `HtmlOutage` owns
  request-scoped state written by `shared.server.ts` and read by `start.ts`;
  `Translations` owns the `Cache` and the source fallback; `Data` owns asset decoding
  and the RPC surface. None is ceremony.
- **The audit's test counts are off.** `page-graphs.test.ts` has 23 `it`s, not 18;
  `nodes.test.ts` has 16, not 12; `twins.test.ts` has 19, not 15; `page-head.test.ts`
  has 16, not 13. `gt-translations.test.ts` is not a merge candidate: it is the only
  test of `Translations`' per-language memoization, which `translation-coverage.test.ts`
  does not cover. `ui/page-title.test.ts` is UI, outside this scope.
- **The audit's module merges collapse real seams.** `format.ts` is the Markdown
  constructor library imported by `discovery/llms.ts`; `nodes.ts` / `page-graphs.ts` /
  `serialize.ts` are three vocabularies (node constructors, page assemblers, graph
  serializer). Only the head merge is taken.

## 4. Decisions

| ID | Decision |
| --- | --- |
| Q1 | Scope: the four SEO/GEO features, the shared `src/domain` / `src/lib` modules they own, the SEO route/loader wiring, and the `experience` / `education` / `data` seams that feed them. |
| Q2 | Semantic freeze; internal structure, names, and tag order may change only where no consumer-visible meaning changes. |
| Q3 | Boundary changes are allowed only as explicit proposals. Shared facts stay in `src/domain`; no sideways feature imports. |
| Q4 | Keep and deepen the service map. Add a service only if it owns a real effectful lifecycle. |
| Q5 | Targeted vocabulary fixes and limited renames; keep the load-bearing terms **Twin**, **Surface**, **Source projection**, **Localizer**, and **Negotiated HTML**. |
| Q6 | Contract-first test pruning: keep the cross-surface/enforcement tests and edge cases; delete only verified duplicates. |
| Q7 | Merge only `page-head.ts` + `route-heads.ts` → `document-head/domain/head.ts`. Keep the JSON-LD and Markdown module seams. |
| Q8 | JSON-LD: `pageGraph` gains a `breadcrumb` flag; `homeJsonLd` goes through it; `schoolSubgraph` folds into `educationJsonLd`; `PageNodeType` moves to `models.ts`; `experienceCollections` takes one object argument. |
| Q9 | Retire **Catalogue**; the shared projection is `discoveryEntries(localizer)` in `discovery/domain/helpers.ts`; `catalogueDocument` → `discoveryDocument`; `CATALOGUE_ENTRIES` disappears. |
| Q10 | Keep the six services (`Data`, `Translations`, `DocumentHead`, `HtmlOutage`, `Markdown`, `DiscoveryDocuments`); reject the audit's service deletions. |
| Q11 | Rename `Experience.type: "e" / "p"` to `Experience.kind: "employment" / "portfolio"`; update both data files; delete `isEmployment`; no published output change. |
| Q12 | Table-drive the four oversized test files; delete only verified duplicates; keep the Markdown injection boundary and every 404/503/HEAD path; capture a one-time output baseline instead of adding a snapshot framework. |
| Q13 | Glossary: remove **Catalogue**; remove the image claim from **Page identity**; redefine **Surface** as a document channel; add **Lead**, **Experience kind**, and **Static page**; no new ADR. |
| Q14 | Use the existing `constants.ts` / `models.ts` / `helpers.ts` convention; no `entries.ts`. |
| Q15 | Slug filter becomes an allowlist grammar (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) plus four reserved root names (`education`, `contact`, `index`, `exp`), with a `public/` root-file test guard. |

## 5. Phases

One green commit per phase: `npm test`, `npm run type-check`, `npm run lint`, and
`npm run gt:check` green after each.

### Phase 1 — Baseline and vocabulary

- Capture the current published output for fixed fixtures into an untracked
  `.scratch/seo-geo-deep-pass/baseline/`: the five content heads (home, education,
  contact, one employment, one portfolio), the 404 and 503 heads, `sitemap.xml`,
  `llms.txt`, the three static Twins, and one experience Twin.
- Rewrite `GLOSSARY.md`:
  - remove **Catalogue**;
  - **Downloadable document**: “published by the site and listed by discovery
    documents and navigation surfaces”;
  - **Page identity**: remove the image claim; state that images, screenshots, and
    card facts belong to the representation that publishes them;
  - **Surface**: one published representation for a consumer — the HTML document
    (including its head and JSON-LD graph), its Markdown **Twin**, a **Discovery
    document**, or the HTTP envelope that carries any of them;
  - **Experience**: state that its `kind` is **Employment** or **Portfolio project**;
  - add **Lead**: the authored sentence published below a static page's heading in its
    Markdown **Twin**; supporting copy, distinct from the rotating **Page highlights**
    intro and from the SEO description;
  - add **Experience kind**: whether an **Experience** is an **Employment** or a
    **Portfolio project**;
  - add **Static page**: one of the site's three fixed HTML pages (`/`, `/education`,
    `/contact`) with authored copy and a Markdown **Twin**.
- Update comments that say “catalogue” to say “static pages and downloadable
  documents” where that is what they mean.
- No behavior change.

### Phase 2 — Discovery entries

- Add `src/features/discovery/domain/helpers.ts` with
  `discoveryEntries(localizer: Localizer)` returning an ordered, discriminated list:
  - `{ kind: "page", path, canonical, twinPath, label, indexSummary }`
  - `{ kind: "download", path, label }`
- `sitemap.ts`: delete `CATALOGUE_ENTRIES`; build the static half from
  `discoveryEntries(SOURCE_LOCALIZER)`; page entries keep the global social image,
  download entries keep no image.
- `llms.ts`: delete `PAGES_SECTION`; build the “Pages” section from page entries and
  the “Optional” section from download entries.
- `services/documents.ts`: rename `catalogueDocument` → `discoveryDocument`.
- Update tests and comments that use “catalogue”.
- `machine-readable-identity.test.ts`, `discovery-documents.test.ts`,
  `sitemap.test.ts`, and `llms.test.ts` stay green.

### Phase 3 — Experience kind and slug grammar

- `experience/domain/models.ts`:
  - `Experience.kind: Schema.Literals(["employment", "portfolio"])`;
  - `ExperienceSection` derives from the schema's kind;
  - replace `RESERVED_SLUGS` with `RESERVED_ROOT_SLUGS`, derived from
    `STATIC_PAGES` keys, the home Twin path, and the literal legacy `exp` prefix;
  - `ExperienceSlug` becomes:
    `Schema.Trim.check(Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), Schema.makeFilter(...))`.
- Update `src/assets/data/en/experience.json` and `pl/experience.json`:
  `"type": "e"` → `"kind": "employment"`, `"type": "p"` → `"kind": "portfolio"`
  (16 entries each language).
- Delete `isEmployment`; replace call sites in `page-identity.ts`, `page-graphs.ts`,
  `twins.ts`, and `partitionExperiences` with `kind === "employment"` or the
  partition helper.
- Update fixtures and tests.
- `models.test.ts`: replace the dot/`.`/`..`/`.md`/surrogate slug tests with the
  grammar test; keep the exact-name route test, the `public/` root-file test, and the
  `imageName` surrogate test.
- No published output change: Twin `type:` stays `work-experience` / `project`;
  article section stays `employment` / `portfolio`; JSON-LD node types stay
  `EmployeeRole` / `CreativeWork` / `SoftwareSourceCode`.

### Phase 4 — JSON-LD internals

- `pageGraph` gains `breadcrumb?: boolean` (default `true`); it includes the
  breadcrumb node only when true. `homeJsonLd` calls `pageGraph` with
  `breadcrumb: false` and drops its hand-built `webPageNode`.
- Fold `schoolSubgraph` into `educationJsonLd`, keeping the empty-list case and the
  `personEdge({ alumniOf })` edge.
- Move `PageNodeType` to `jsonld/domain/models.ts`.
- `experienceCollections({ employment, projects, localizer })`.
- Table-drive `page-graphs.test.ts` and `nodes.test.ts`; keep the empty-list, omission,
  dedupe, role-normalization, page-node-order, `@id`-fragment, merge, and `</script>`
  escape cases.

### Phase 5 — Head merge, test consolidation, verification

- Merge `page-head.ts` + `route-heads.ts` into `document-head/domain/head.ts`.
  Update imports in `document-head/services/document-head.ts`, `routes/-{$slug}.tsx`,
  `routes/education.tsx`, `routes/contact.tsx`, `machine-readable-identity.test.ts`,
  `page-head.test.ts`, and `head.test.ts`.
- Merge `page-head.test.ts` into `head.test.ts`; table-drive the per-page content
  cases and keep the route-outcome cases, the absence tests (no dates, no keyword
  meta, no `ItemList`), the image-alt test, and the `</script>` escape test.
- Table-drive `twins.test.ts`; keep the experience-twin edge cases (no links, no
  optional content, fixed labels, dedupe, whitespace normalization) and the
  dead-end/404 cases.
- Keep `gt-translations.test.ts`; it is the only test of `Translations`' per-language
  memoization.
- Run `npm run gt:generate` after the head merge. A pure file move can reorder
  `src/_gt/*.json`; commit that reorder and record it. No `msg()` source string is
  added, removed, or edited.
- Diff the phase-1 baseline against the final output. Any difference is a failure
  unless it is an intentionally recorded, approved signal change.
- Manual wire spot-check against the local Vite server: EN/PL home, one detail page,
  one 404, `sitemap.xml`, `llms.txt`, `index.md`, one experience `.md`, `robots.txt`,
  plus `Link`, `Content-Language`, `Vary`, and `Cache-Control` on each.

## 6. Test policy

**Keep, untouched:**

- `machine-readable-identity.test.ts`, `discovery-documents.test.ts`,
  `localization-enforcement.test.ts`, `translation-coverage.test.ts`,
  `-surfaces.test.ts`, `document-head.test.ts`, `head.test.ts`, `format.test.ts`
  (the Markdown injection boundary), `sitemap.test.ts` and `llms.test.ts` edge cases,
  `models.test.ts`, `urls.test.ts`, `links.test.ts`, `gt-translations.test.ts`,
  and every 404/503/HEAD path.

**Table-drive, keeping every assertion:**

- `page-graphs.test.ts` (23 `it`s)
- `nodes.test.ts` (16 `it`s)
- `page-head.test.ts` (16 `it`s; merged into `head.test.ts`)
- `twins.test.ts` (19 `it`s)

**Delete only after verification:**

- A test whose entire assertion set is a strict subset of a cross-surface or
  higher-seam test, and whose deletion leaves that property owned elsewhere.
- Tests made structurally impossible by the grammar (`.`/`..`, `.md` suffix, slug
  surrogates), because the grammar test owns the same failure mode.
- `ui/page-title.test.ts` is out of scope; do not touch it.

The audit's specific delete list is a candidate list, not a mandate. Each candidate is
read against the surviving owner before deletion. The target is a smaller, clearer
suite with no coverage loss, not a line-count target.

## 7. Out of scope

New schema types, new signals, URL changes, `hreflang`, `/pl/` URLs, sitemap
`lastmod`, the legacy `/exp/*` redirect routes, the other six features, deployment,
on-page rewrites, the date-less `EmployeeRole` limitation, and the English-only
Googlebot view of negotiated HTML. `_scratchpad/` is personal and is not touched.

## 8. Acceptance

- `npm test`, `npm run type-check`, `npm run lint`, and `npm run gt:check` green after
  every phase.
- The phase-1 baseline and the final output match exactly.
- Every deleted assertion has a surviving owner, verified by reading.
- No new service, no new URL, no new head value, no changed machine-document byte.
- The glossary no longer claims a **Catalogue**, a page image in **Page identity**, or
  JSON-LD as a separate **Surface**.
- Final test counts and the manual wire spot-check are recorded in the verification
  section.

## 9. Issues

| File | Phase | Status |
| --- | --- | --- |
| `issues/01-baseline-and-vocabulary.md` | 1 | open |
| `issues/02-discovery-entries.md` | 2 | open |
| `issues/03-experience-kind-and-slugs.md` | 3 | resolved |
| `issues/04-jsonld-internals.md` | 4 | resolved |
| `issues/05-head-merge-and-verification.md` | 5 | resolved |

## 10. Verification result

- Baseline before Phase 1: 38 test files / 278 tests; `type-check`, `lint`, `gt:check`
  green.
- Phase 1 — baseline captured (7 heads × EN/PL, sitemap, llms, robots, 7 Twins);
  glossary and comments updated; 38 files / 278 tests; all four gates green.
- Phase 5 — head modules merged into `document-head/domain/head.ts`;
  `page-head.test.ts` merged into `head.test.ts` and the static-twin tests
  table-driven; `gt:generate` produced no dictionary reorder; the phase-1 baseline diff
  is byte-identical. Final: 38 files / 271 tests; all four gates green.

**Manual wire spot-check** (built server, `Accept-Language` default EN and `pl`):
home, `/education`, `/contact`, `/benefit-finance` = 200; `/index.md`,
`/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/my-cv.pdf` = 200; `/no-such-page` =
404. HTML carries `Vary: Cookie, Accept-Language` and switches its
`Content-Language` and meta copy with `Accept-Language: pl`; the twins and discovery
documents carry `Content-Language: en`, `Content-Location`, `Vary: Origin` and never
switch. `Link` advertises canonical + `rel=describedby` llms.txt and never self-references
on llms.txt. Home's `<title>`, description, canonical, `rel=alternate`
`/index.md`, noindex robots bytes, exactly one `application/ld+json` block opening with
`@context: https://schema.org`, and no `ItemList` all match the captured baseline.
`/benefit-finance.md` publishes `type: "work-experience"` and answers `HEAD` with the same
200 and the same envelope headers (`Content-Location`, `Vary: Origin`,
`Content-Language: en`) as the `GET`.
- Phase 4 — `pageGraph` unified with a `breadcrumb` flag, `schoolSubgraph` folded into
  `educationJsonLd`, `PageNodeType` moved to `models.ts`,
  `experienceCollections` object-argumented; graphs byte-identical to the baseline;
  38 core files / 278 tests; all four gates green.
- Phase 3 — `Experience.kind` renamed, both datasets migrated, `isEmployment` deleted,
  the slug filter became a grammar plus four derived names, and `models.test.ts` rewritten
  around the grammar, the reservation set and the `public/` guard; output matches the
  baseline; 38 core files / 278 tests; all four gates green.
- Phase 2 — discovery projection landed; sitemap/llms bytes match the baseline;
  38 core files / 278 tests plus the local-only baseline diff; all four gates green.
