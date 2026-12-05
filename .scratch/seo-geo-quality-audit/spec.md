# SEO/GEO quality audit and simplification

Status: complete
Date: 2026-12-05
Scope: `document-head`, `jsonld`, `markdown`, `discovery`, their direct domain/data/asset dependencies, and TanStack route/response wiring.

## Objective

Audit the published SEO/GEO surfaces against current search guidance and the authored site facts. Correct evidenced quality issues, then remove redundant representations and boilerplate that make the implementation harder to maintain.

## Agreed decisions

1. Evidence-backed changes to published metadata or machine documents are in scope.
2. The scope is the four SEO/GEO features and their direct inputs and route wiring. Unrelated UI, general Core Web Vitals work, legacy `/exp/*` routes, and deployment are out of scope unless a direct SEO dependency is found.
3. Keep one negotiated canonical URL per page. Do not introduce localized paths or `hreflang`; Googlebot's English-only view of negotiated HTML is an accepted limitation (ADR-0001).
4. Keep Markdown Twins, `llms.txt`, `sitemap.xml`, and `robots.txt` as English source documents (ADR-0002). Twins and `llms.txt` remain optional direct-retrieval surfaces; do not claim they improve Google rankings.
5. Preserve the current crawler policy: search, AI input, and AI training are permitted.
6. Do not invent structured employment dates from the display-only `year` values. Keep `EmployeeRole` date-free until exact start/end facts are authored.
7. Effect Services own I/O, state, recovery, and runtime boundaries. Keep pure projections pure; use Effect modules for composition and plain TypeScript for direct reads (ADR-0003/0004).
8. Delete or merge tests only when their contract is redundant or structurally enforced. Preserve wire, cross-surface, localization, and distinct failure-path coverage.
9. Update or add focused coverage for changed behavior, then run `npm test`, `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, and `npm run build`.
10. Record the work here with numbered issues. Update the glossary only if domain language changes; add an ADR only for a durable, surprising trade-off.

## Audit findings

### Search guidance

- Google says its AI Search features use the same crawlability, indexing, content, and structured-data foundations as Search; special AI text files and AI-specific schema are not requirements ([AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)). This supports retaining the existing machine documents only as optional retrieval surfaces.
- Google recommends concise, descriptive titles and a prominent page title that accurately represents the content ([title links](https://developers.google.com/search/docs/appearance/title-link)). The static page model stored separate `heading` and `title` copy. The home H1 was “My Resume” while its page title was “Web Developer in Rzeszów, Poland”; education and contact also carried separate heading strings. This duplicated copy and made page identity inconsistent across surfaces.
- Google says descriptions should be unique, accurate to each page, and can be generated from page-specific data ([snippets](https://developers.google.com/search/docs/appearance/snippet)). Current static descriptions are page-specific; experience descriptions are generated from each authored experience.
- Google uses sitemap `lastmod` only when it is accurate and reflects a significant update ([sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)). The site has no reliable per-page modification facts, so the sitemap correctly omits it.
- The homepage's `ProfilePage` graph describes the site's single-person profile and points to a connected `Person` node. No evidence currently supports replacing it with a richer-result type or adding unverified properties ([ProfilePage guidance](https://developers.google.com/search/docs/appearance/structured-data/profile-page)).

### Code and data

- The static page source duplicated `heading` alongside `title`; routes and Twins read the former while metadata and JSON-LD read the latter. The implementation now uses one localized HTML title for the visible H1 and machine metadata/JSON-LD, and the same English source title for each Twin H1. Two messages proved unused and were removed from the generated catalogues; “My Education” remains in use elsewhere.
- Employment data contains presentation labels such as “Mar 2026”, year ranges, and “Too Long”. The schema has no explicit start/end fields, so no structured date can be derived safely.
- Earlier SEO/GEO passes removed verified test duplication and reviewed the service/projection and machine-document lifecycle boundaries. This audit found no additional test whose contract was redundant: the surviving tests cover distinct cross-surface, localization, wire-format, crawler-policy, encoding, and failure-path guarantees. No new Effect Service or adapter seam was justified; the remaining projections are pure and the existing Services own data access and response recovery.
- Search Console is not connected. This pass will not make claims about traffic, indexing coverage, or real query performance.

## Phases

1. Audit route heads, structured data, response envelopes, Twins, `llms.txt`, sitemap, robots, and the tests that own their contracts.
2. Align static page title identity across metadata, visible H1s, and Twins; remove the now-dead heading strings and update generated dictionaries/baselines.
3. Review remaining abstractions and tests against the accepted Effect boundary and wire contracts; remove only newly verified dead or duplicate code.
4. Run the agreed checks and record their results. Do not deploy.

## Acceptance

- For negotiated HTML, the document title, `og:title`, JSON-LD page name, and visible H1 use the same localized title. The English Twin H1 uses the source-language version of that same title.
- No URL, canonical, language-negotiation, machine-document language, or crawler-permission policy changes.
- No structured dates are added without explicit source facts.
- Generated translation dictionaries are current.
- Distinct wire and failure-path contracts remain covered; any deleted assertion has a surviving owner.
- All agreed checks pass, and the spec records the final result.

## Issues

| File | Phase | Status |
| --- | --- | --- |
| `issues/01-audit-public-surfaces.md` | 1 | complete |
| `issues/02-align-static-page-identity.md` | 2 | complete |
| `issues/03-remove-verified-redundancy.md` | 3 | complete |
| `issues/04-update-contracts-and-verify.md` | 4 | complete |

## Verification

- `npm test -- --run`: 37 files and 176 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 99 translatable entries found.
- `npm run gt:check`: passed; generated catalogs are current.
- `npm run build`: passed.
- Semantic freeze: all 27 published-output baselines compare successfully; the three static Twin H1s carry the title identity change.
- `git diff --check`: passed.

Search Console was not connected, so the review covers authored facts, rendered projections, and published contracts rather than live indexing or query performance. No test files were removed because the surviving SEO/GEO tests own distinct contracts.

