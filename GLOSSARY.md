# Glossary

Terms this repository uses for the SEO/GEO surfaces. Prefer these names in code,
tests and issues.

## Page identity

The canonical facts one page publishes: canonical URL, title, description,
language and image. Every surface projects the same identity; none rebuilds it.
Implemented by `PageIdentity` in `src/domain/models.ts`. A static page resolves to
a `StaticPageProjection` through `localizedStaticPage` (request language) or
`sourceStaticPage` (English source); an experience resolves through `experienceSeo`
(request language) or `experienceSourceSeo` (English source).

## Surface

One representation of a page identity. The site has six: the HTML head, the JSON-LD
graph, the Markdown twin, `sitemap.xml`, `llms.txt`, and the HTTP envelope /
`Link:` headers. A change to one surface is incomplete until the cross-surface test
agrees.

## Twin

The Markdown representation of one page (`/index.md`, `/education.md`,
`/contact.md`, `/{slug}.md`). Always the English source document; it shares the
page's canonical HTML URL and never claims to be a localized HTML alternate.

## Catalogue

The invariant is one authored declaration plus a compiler-forced registration, not a
separate list per surface:

- `STATIC_PAGES` in `src/domain/pages.ts` is the one authored declaration of static
  page identity and copy; `DOWNLOADABLE_DOCUMENTS` in
  `src/domain/public-documents.ts` is the one declaration of public PDFs.
- Registration is forced by the type system: `PAGE_TWINS`
  (`src/features/markdown/services/pages.ts`) and `PAGE_DOCUMENT_BUILDERS`
  (`src/features/markdown/domain/twins.ts`) are both keyed by `PagePath`, so adding a
  page path fails the build until every surface registers it.
- Every other view is derived, never hand-maintained: `STATIC_PAGE_PATHS`,
  `DOWNLOADABLE_DOCUMENT_PATHS`, `PAGE_ENTRIES`.

## Localizer

The language a request resolved, paired with the translator for it:
`{ language, translate }`. A builder takes one `Localizer` (or `Localized<A>`, a
value intersected with it) instead of reading the process-wide translator cache, so a
head is a pure function of its arguments and its tests need no primed dictionary
(ADR-0003).

## Image facts

The written description of a published image (`ImageFacts`: `src`, `mime`, `width`,
`height`), shared by social cards, JSON-LD and the sitemap so every surface names the
same file with the same dimensions. `imageObject` turns one into a JSON-LD
`ImageObject`; `SocialImage` adds the localized `alt`.

## Page head

The `PageHead` one indexable page publishes: its meta tags, canonical and
Markdown links, and the JSON-LD script. Built by `homeHead`, `educationHead`,
`contactHead` and `experienceHead` from one `Localizer`; `notFoundHead` and
`unavailableHead` (in `src/features/document-head/domain/error-head.ts`) are the
error variants. `routeHead` chooses between them at the request boundary so a head
never resolves a translator of its own.

## Source projection

The English-only projection of a page identity that the machine-readable
surfaces read: `sourceStaticPage`, `experienceSourceIdentity`,
`experienceSourceSeo`, `experienceImageAltSource` and `experienceHeadlineSource`.
A source projection resolves `sourceTranslate` instead of the request's
translator, so the Markdown twins, `llms.txt`, `sitemap.xml` and `robots.txt`
cannot inherit the visitor's language (ADR-0002).

## Discovery document

A machine-readable document whose job is to point at other crawl surfaces:
`robots.txt`, `sitemap.xml` and `llms.txt`. Discovery documents name other
surfaces, never a redundant reference to themselves, and are English-only
(ADR-0002).

## AI index

`llms.txt`, the concise machine-readable index of pages, experiences and downloads,
built by `src/features/discovery/domain/llms.ts`. Advertised in `robots.txt`, the
HTML `Link:` header and the root head. It is not a sitemap and does not replace one.

## Negotiated HTML

The localized HTML response. Its language comes from the locale cookie or
`Accept-Language`, it varies on both, and its canonical URL does not change with
the language (ADR-0001).
