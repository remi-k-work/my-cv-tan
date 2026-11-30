# Glossary

Terms this repository uses for the SEO/GEO surfaces. Prefer these names in code,
tests and issues.

## Page identity

The canonical facts one page publishes: canonical URL, title, description,
language and image. Every surface projects the same identity; none rebuilds it.
Implemented by `PageIdentity` in `src/domain/models.ts` and resolved per page kind by
`staticPageCopy` / `experienceSeo` (localized) or `staticPageSource` /
`experienceSourceSeo` (English source).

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

A single declaration that every surface reads instead of keeping a second list:

- `STATIC_PAGES` in `src/domain/pages.ts` — static page identity and copy;
- `DOWNLOADABLE_DOCUMENTS` in `src/domain/discovery.ts` — public PDFs;
- `PAGE_TWINS` in `src/features/markdown/services/pages.ts` — the static Markdown twins.

## Page head

The `PageHead` one indexable page publishes: its meta tags, canonical and
Markdown links, and the JSON-LD script. Built by `homeHead`, `educationHead`,
`contactHead` and `experienceHead` from one `Translation` (`{ preferredLanguage,
translate }`); `notFoundHead` and `unavailableHead` are the error variants.
`routeHead` chooses between them at the request boundary so a head never resolves
a translator of its own.

## Source projection

The English-only projection of a page identity that the machine-readable
surfaces read: `staticPageSource`, `experienceSourceIdentity`,
`experienceSourceSeo`, `experienceImageAltSource` and `experienceHeadlineSource`.
A source projection resolves `translateSource` instead of the request's
translator, so the Markdown twins, `llms.txt`, `sitemap.xml` and `robots.txt`
cannot inherit the visitor's language (ADR-0002).

## AI index

`llms.txt`, the concise machine-readable index of pages, experiences and downloads,
built by `src/features/discovery/domain/llms.ts`. Advertised in `robots.txt`, the
HTML `Link:` header and the root head. It is not a sitemap and does not replace one.

## Discovery document

A machine-readable document whose job is to point at other crawl surfaces:
`robots.txt`, `sitemap.xml` and `llms.txt`. Discovery documents name other
surfaces, never a redundant reference to themselves, and are English-only
(ADR-0002).

## Negotiated HTML

The localized HTML response. Its language comes from the locale cookie or
`Accept-Language`, it varies on both, and its canonical URL does not change with
the language (ADR-0001).
