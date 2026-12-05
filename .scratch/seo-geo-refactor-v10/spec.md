# SEO/GEO refactor v10

Status: complete
Scope: the SEO/GEO features, their direct domain/data dependencies, and TanStack
route and response wiring.

## Objective

Simplify the SEO/GEO implementation while keeping every published claim aligned
with the authored site and the actual page content. Remove only verified
redundancy, preserve distinct contract coverage, and use Effect at the existing
effectful boundaries.

## Agreed decisions

1. Optimize technical correctness, crawlability, and maintainability. Do not
   claim ranking or AI-citation improvements without Search Console or equivalent
   measurement.
2. Evidence-backed changes to published metadata and machine documents are in
   scope. Keep one canonical URL per page and the current language negotiation
   model (ADR-0001).
3. Keep the current crawler policy: public content is allowed for search, AI
   input, and AI training. The `/api/` paths remain disallowed.
4. Keep English Twins and `llms.txt` as optional direct-retrieval surfaces. Do
   not claim they improve Google rankings (ADR-0002).
5. Keep the six Effect services and the existing boundary: services own I/O,
   state, recovery, and runtime integration; pure projections remain pure
   (ADR-0003). Use Effect modules where values are composed and plain TypeScript
   for direct reads (ADR-0004). Machine-document family services remain separate
   (ADR-0005).
6. Model Remi Forge as the publisher `Person`; remove the duplicate site-wide
   `Organization`, while retaining `Organization` nodes for authored employers.
7. Treat experience routes as website objects in Open Graph; remove their
   `article:*` metadata because they publish employment and portfolio records,
   not editorial articles.
8. Keep the global share image in OG/Twitter metadata. Remove it as the primary
   image of static pages and from their sitemap entries. Keep the sitemap image
   list selective: list all three screenshots on each experience page and leave
   other rendered page images discoverable from their HTML `<img>` elements.
9. Remove or merge tests only when their contract is covered elsewhere or
   structurally enforced. The current audit found no redundant test contract;
   retain the semantic baseline and distinct route, localization, identity, and
   failure-path coverage. Update expectations and snapshots for approved output
   changes.
10. Do not invent employment dates or sitemap `lastmod` values. Keep the known
    limitation that crawlers without a language preference receive English.

## Changes

### Site and share identity

- Point website and project `publisher` references to the existing `Person`.
- Delete the synthetic site-wide publisher `Organization`; preserve employer
  organizations in employment graphs.
- Set experience page `og:type` to `website` and remove `article:author`,
  `article:publisher`, and `article:section`.

### Page image identity

- Keep `opengraph-image.jpg` for static OG/Twitter cards only.
- Omit the social-card image from static page `primaryImageOfPage` graph data and
  static sitemap entries.
- Publish screenshot variants `a`, `b`, and `c` for each experience page in the
  image sitemap. Do not add a sitemap inventory for carousel, certificate, or
  portrait images already present in rendered HTML.
- Update the glossary definition of **Image facts** to distinguish social-card
  images from images shown in page content.

### Refactor and test policy

- Keep current service and feature boundaries. No new service, registry, or
  cross-family document runner is planned.
- Remove dead or redundant implementation details only when their absence is
  established by source and contract review. No test deletion is currently
  justified.
- Keep the permanent semantic baseline; recapture its expected outputs only for
  the approved metadata and sitemap changes.
- Do not move files containing `msg()` strings. Keep translation catalogs
  unchanged unless generation proves otherwise.

## Phases

1. Correct publisher identity and Open Graph content type.
2. Align page-image graph data and sitemap entries; retain a selective image
   sitemap.
3. Review focused tests and update contract assertions and semantic baselines.
4. Run the existing test, type, lint, translation, build, and diff checks; record
   results here.

## Acceptance

- HTML canonicals, language negotiation, machine-document language, crawler
  permissions, and public URLs are unchanged.
- JSON-LD uses one truthful site publisher identity and preserves employer
  organizations.
- Experience social metadata no longer identifies career/project records as
  articles.
- Static social-card imagery remains available for sharing but is not claimed as
  a static page's primary content image or sitemap image.
- Experience sitemap entries name all three screenshot files; other visible
  images remain discoverable through HTML.
- No distinct contract test is deleted. Updated snapshots match the accepted
  output changes.
- The spec records verification results and current test counts.

## Issues

| File | Phase | Status |
| --- | --- | --- |
| `issues/01-correct-publisher-and-open-graph.md` | 1 | resolved |
| `issues/02-align-page-images.md` | 2 | resolved |
| `issues/03-update-contracts-and-snapshots.md` | 3 | resolved |
| `issues/04-verify-and-record-results.md` | 4 | resolved |

## Verification

Verified on 2026-12-05:

- `npm.cmd test -- --run`: 37 files / 178 tests passed.
- `npm.cmd run type-check`: passed.
- `npm.cmd run lint`: passed.
- `npm.cmd run gt:validate`: passed; 99 translatable entries found.
- `npm.cmd run gt:check`: passed; generated translation sources are clean.
- `npm.cmd run build`: passed.
- `git diff --check`: passed.
- Semantic freeze: all 27 published-output baselines pass. Updated head and sitemap
  baselines contain only the accepted publisher, Open Graph, and image-sitemap changes.
- No test files were removed. Focused route, structured-data, sitemap, and semantic
  contracts cover the changed output.

## References

- [Google AI optimization guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Google image sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps)
- [Google structured-data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- [Schema.org `publisher`](https://schema.org/publisher)
- [Open Graph Protocol](https://ogp.me/)

