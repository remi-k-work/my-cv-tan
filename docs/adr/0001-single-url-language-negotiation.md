# ADR-0001: One URL per page, language negotiated

Status: accepted
Date: 2026-11-30

## Context

The site serves English and Polish copy for the same pages. The router has one route
per page (`/`, `/education`, `/contact`, `/{slug}`), and the root loader resolves the
visitor's language from the locale cookie and `Accept-Language`. Async `head()`
callbacks run `DocumentHead`, which resolves the matching localizer before composing
metadata and JSON-LD.

A second architecture was available: localized URL prefixes (`/pl/...`), with the
language encoded in the address. That would make every page independently
addressable and allow `hreflang` alternates, at the cost of duplicate route trees,
duplicate canonical logic and a larger crawl surface.

## Decision

A page has one URL. Its HTML is negotiated; its canonical does not change with the
visitor's language. There is no `hreflang` and no language-specific alternate URL.

The machine-readable surfaces (Twins, `llms.txt`, `sitemap.xml`,
`robots.txt`) are English source documents and are not negotiated either (see
ADR-0002).

## Consequences

- One canonical per page, one sitemap entry per page, one cross-surface identity.
- `Content-Language` and `Vary: Cookie, Accept-Language` describe the HTML
  negotiation; machine responses pin `Content-Language: en` and emit no `Vary`.
- Search engines that send no language preference see English. Polish HTML is not
  independently addressable or indexable; `og:locale:alternate` is the only
  language-variant signal.
- `hreflang` is correctly absent: there is no second URL for it to name.

## Revisit trigger

Revisit if Polish organic search demand justifies the duplicate route tree, or if a
crawler requirement cannot be met without addressable localized URLs. That is a
separate architecture project, not a metadata fix.
