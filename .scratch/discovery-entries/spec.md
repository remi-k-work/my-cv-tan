# Discovery entry projection for Discovery documents

Status: implemented
Date: 2026-12-09
Scope: Introduce a language-invariant **Discovery entry** projection for the fixed **Static pages** and **Downloadable documents**, and make the sitemap and **AI index** serialize it. Published `sitemap.xml` and `llms.txt`, ordering, labels, summaries, URLs, and all other Surfaces stay unchanged.

## Problem Statement

The sitemap and the **AI index** each assemble the same fixed list — the three **Static pages** and the three **Downloadable documents** — from raw settings and URL builders:

- `ai-index.ts` reads `label`, `summary`, and the **Twin** URL from `STATIC_PAGES` and `staticPageAddress`, and reads each download's `label` and `path`.
- `sitemap.ts` rebuilds the same fixed list from `STATIC_PAGE_PATHS`, `staticPageAddress`, `DOWNLOADABLE_DOCUMENTS`, and `absoluteUrl`.

The **Page address** work centralized the canonical and Twin facts, but no module owns which fixed things the **Discovery documents** list or the facts each needs to name them. Adding or removing a Static page or Downloadable document requires coordinated edits in two serializers. `GLOSSARY.md` already names **Discovery entry** as the projection for exactly this: one Static page or Downloadable document as listed by **Discovery documents**, with the facts those documents need to name it.

The published behavior is correct. The problem is locality and leverage: one fixed list has two assemblies, and either serializer can drift from the other.

## Solution

Make **Discovery entry** one English-only **Source projection** of the fixed listed things:

- A discovery-domain module composes the Static page settings and addresses and the Downloadable document list into `DISCOVERY_ENTRIES`, one entry per listed thing, carrying the facts the **Discovery documents** need.
- The sitemap and the **AI index** become serializers of that projection. The sitemap reads `path` and `canonical`; the **AI index** reads `label`, `canonical`, `twinUrl`, and `summary` for pages and `label` and `canonical` for documents.
- URL building (`absoluteUrl`, Twin URL) and settings reads leave the serializers.

This is behavior-preserving. Published `sitemap.xml` and `llms.txt`, entry order, labels, summaries, URLs, crawl policy, and the education **Twin** stay unchanged. Per ADR-0005, a Discovery entry projection is not a document registry; the sitemap and **AI index** keep their own serializers. No ADR is added because this is a reversible in-process refactor with no surprising trade-off.

## User Stories

1. As a search engine, I want `sitemap.xml` to publish the same locations in the same order as before, so that my crawl does not change.

2. As an AI fetcher, I want `llms.txt` to publish the same page and download links with the same labels and summaries, so that citations keep resolving.

3. As a maintainer, I want one projection that names the fixed listed things, so that adding or removing a Static page or Downloadable document edits one module.

4. As a maintainer, I want page labels and summaries read once, so that the two Discovery documents cannot disagree about a page's name.

5. As a maintainer, I want URL building to leave the serializers, so that `absoluteUrl` and Twin-URL derivation have one owner.

6. As a maintainer, I want the sitemap to stay localizer-free and never translate a label it does not publish.

7. As a maintainer, I want the **AI index** to keep its `Pages` and `Optional` sections in their current order and shape.

8. As a maintainer, I want the education **Twin** to keep reading `DOWNLOADABLE_DOCUMENTS`, so that a **Twin** is not treated as a **Discovery document**.

9. As a maintainer, I want Discovery entry to stay a projection, not a registry, so that ADR-0005 remains true and serializers stay in charge of their formats.

10. As a test author, I want the existing serializer and cross-surface suites to pin the output, so that no new test file is needed.

11. As a reviewer, I want all published output frozen, so that this refactor hides no SEO/GEO behavior change.

12. As a future contributor, I want no Effect service, registry, or new ADR for this projection, so that pure data stays plain TypeScript.

## Implementation Decisions

- Add `src/features/discovery/domain/discovery-entries.ts` exporting `DiscoveryEntry` and `DISCOVERY_ENTRIES`.

- `DiscoveryEntry` is a discriminated union on `kind`:
  - a `"page"` entry carries `path`, `canonical`, `twinUrl`, `label`, and `summary`;
  - a `"document"` entry carries `path`, `canonical`, and `label`.
  The sitemap uses `path` and `canonical`; the **AI index** uses the remaining facts.

- A Discovery entry is an English-only **Source projection**: it carries the English `label` and `summary`, computed inside the module with `SOURCE_LOCALIZER`, the same way **Experience listing** and `ai-index.ts` resolve English copy today. It takes no `Localizer` parameter.

- `DISCOVERY_ENTRIES` composes:
  - one `"page"` entry per `STATIC_PAGE_PATHS`, in settings order, with `canonical` and `twinUrl` from `staticPageAddress(path)` and `label`/`summary` from `STATIC_PAGES[path]` (`label` translated through `SOURCE_LOCALIZER`; `summary` is the authored `indexSummary`);
  - one `"document"` entry per `DOWNLOADABLE_DOCUMENTS`, in list order, with `canonical` from `absoluteUrl(path)` and `label` translated through `SOURCE_LOCALIZER`.

- The module lives in the discovery feature rather than `src/domain` because it resolves `SOURCE_LOCALIZER`; `src/domain` does not import `@/lib`, and `@/lib/gt-translations` already imports `src/domain`, so a domain-level module would create a cycle.

- The sitemap's fixed entries become a mapping of `DISCOVERY_ENTRIES` to its internal `SitemapEntry` (`path`, `loc: canonical`, no images). Experience entries and their images stay as they are. `SitemapEntry`, the crawl-policy filter, and dedupe stay internal to `sitemap.ts`.

- The **AI index**`s `Pages` section maps the `"page"` entries through `aiIndexEntry` in order, and its `Optional` section maps the `"document"` entries through `mdLink(label, canonical)`. The section order, bullets, and link text are unchanged.

- Remove the now-unused settings and URL imports from the two serializers (`STATIC_PAGES`, `STATIC_PAGE_PATHS`, `staticPageAddress`, `absoluteUrl`, and `DOWNLOADABLE_DOCUMENTS` where they are no longer read). The **AI index** keeps `translate` for its other sections.

- Do not change `STATIC_PAGES`, `staticPageAddress`, `DOWNLOADABLE_DOCUMENTS`, `experienceListing`, crawl policy, robots, the machine-document response envelope, or the education **Twin** (`src/features/twins/domain/static.ts`), which stays on `DOWNLOADABLE_DOCUMENTS`.

- Do not include **Experiences** in Discovery entry; they are named by **Experience listing**.

- Do not add an Effect service, Layer, runtime dependency, path registry, or new ADR. ADR-0005 remains the governing decision. ADR-0003, ADR-0004, ADR-0006, and ADR-0007 remain unchanged.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. For this change, that is the published text of the two **Discovery documents**, with the existing cross-surface identity suite as the agreement seam.

- Keep `sitemap.test.ts`: it pins crawl-policy filtering, escape behavior, dedupe, and order through `buildSitemapXml`.
- Keep `ai-index.test.ts`: it pins the site facts, the non-empty H2 file lists, the `Optional` section placement, and the canonical-beside-listing behavior through `buildAiIndex`.
- Keep the cross-surface identity suite: it pins that every Static page and Downloadable document advertised by the **AI index** and the sitemap still agrees with the **Page address**.
- Update focused serializer expectations only if an existing assertion names a settings symbol that moves; the published strings must not change.
- No new test file is added. No serializer behavior is mocked.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check` (no copy or translation-catalog moves)
- `npm run build`
- `git diff --check`

## Out of Scope

- The other architecture candidates: narrowing **Page identity** beyond sourcing its canonical type, and deriving `PageData` from `Data`.
- Adding **Experiences** to Discovery entry.
- Making the education **Twin** or any other **Twin** consume Discovery entry. A **Twin** is not a **Discovery document**.
- Changing published `sitemap.xml` or `llms.txt` text, ordering, labels, summaries, URLs, crawl policy, robots directives, statuses, or headers.
- Changing `STATIC_PAGES`, `staticPageAddress`, `DOWNLOADABLE_DOCUMENTS`, `cvPdfHref`, or the education Twin's `Documents` section.
- A shared Machine document runner or path-keyed registry. ADR-0005 remains unchanged.
- Adding an Effect service, Layer, runtime dependency, or new ADR.
- Reopening the **Page address** glossary entry, ADR-0007, the completed Page address spec, or the completed Page type spec.
- Implementing a ticket before this spec and its ticket breakdown are approved.

## Further Notes

- **Discovery entry** is already defined in `GLOSSARY.md` and already listed as a possible **Source projection**; no glossary change is needed.

- The projection is English-only because both **Discovery documents** are. A future localized discovery document would need a different projection, not a `Localizer` on this one.

- The sitemap ignores labels, so a single projection carrying them does not translate anything at sitemap call time; the English labels are resolved once at module load, exactly as the **AI index** resolves its sections today. This keeps ADR-0007's "sitemap stays localizer-free" consequence: the sitemap interface still takes no `Localizer`.

- Revisit if a third **Discovery document** appears, if a **Twin** needs the same fixed list, or if a fixed listed thing gains a fact only one document needs.
