# 02 — Discovery entries

Type: task
Status: resolved
Phase: 2

## Task

Retire the **Catalogue** vocabulary and remove the duplicated static-page projection
between `sitemap.xml` and `llms.txt`. The shared projection becomes a discovery-domain
helper, not a site-wide concept.

## Steps

1. Add `src/features/discovery/domain/helpers.ts` with
   `discoveryEntries(localizer: Localizer)` returning an ordered, discriminated list:
   - `{ kind: "page", path, canonical, twinPath, label, indexSummary }`
   - `{ kind: "download", path, label }`
   Resolve page fields through `staticPage(path, localizer)`; resolve download labels
   from `DOWNLOADABLE_DOCUMENTS`. Build the list per call; no module-level cache.
2. `sitemap.ts`:
   - delete `CATALOGUE_ENTRIES`;
   - build the static half from `discoveryEntries(SOURCE_LOCALIZER)`;
   - page entries keep the global social image; download entries keep no image;
   - keep the existing crawl filter, dedupe, and XML escaping.
3. `llms.ts`:
   - delete `PAGES_SECTION`;
   - build the “Pages” section from page entries with `mdIndexEntry`;
   - build the “Optional” section from download entries with the existing
     `mdDocumentLinks` shape;
   - keep the pre-H2 notes, grouped experience sections, profiles, and fallback body.
4. `services/documents.ts`: rename `catalogueDocument` → `discoveryDocument`.
5. Update comments and test names that use “catalogue”.
6. Run the gates.

## Acceptance

- `sitemap.xml`, `llms.txt`, and `robots.txt` bytes are unchanged.
- `machine-readable-identity.test.ts`, `discovery-documents.test.ts`,
  `sitemap.test.ts`, and `llms.test.ts` green.
- No `Catalogue`/`catalogue` identifier or prose left in `src/`, except the historical
  ADR-0005 body.
- `npm test`, `npm run type-check`, `npm run lint`, `npm run gt:check` green.

## Comments

- `discoveryEntries(localizer)` returns page entries plus download entries; pages carry
  `title` as well as `label` so the sitemap keeps its `image:title` bytes.
- Discovery documents are English-only by enforcement, so the helper publishes the
  authored source labels and never calls the translator; `staticPage` resolves the page
  identity through the caller's `SOURCE_LOCALIZER`.
- `CATALOGUE_ENTRIES` and `PAGES_SECTION` are gone; sitemap and llms build the
  projection per document build.
- `catalogueDocument` → `discoveryDocument`.
- Baseline diff passed byte-for-byte; 38 core files / 278 tests, plus the local-only
  baseline diff; `type-check`, `lint`, `gt:check` green.
