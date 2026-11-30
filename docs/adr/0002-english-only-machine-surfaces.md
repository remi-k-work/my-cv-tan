# ADR-0002: Machine-readable surfaces are English source documents

Status: accepted
Date: 2026-11-30

## Context

The site publishes localized HTML and JSON-LD for readers, and a set of
machine-readable documents for crawlers, AI fetchers and citations: the Markdown
twins (`*.md`), `llms.txt`, `sitemap.xml` and `robots.txt`.

Two policies were possible:

1. Localize every surface, so a Polish request yields Polish Markdown and indexes.
2. Keep the machine surfaces fixed to the authored English source.

Localizing machine surfaces would make their bytes depend on request headers,
requiring `Vary` and fragmenting caches. It would also make a citation's language
depend on which fetch won, and would register English-only copy in the translation
dictionary a second time.

## Decision

Markdown twins, `llms.txt`, `sitemap.xml` and `robots.txt` are fixed English source
documents. They publish `Content-Language: en`, never emit `Vary` for locale, and
never claim a localized alternate (`hreflang`, alternate `Link` types).

The English guarantee is structural: these features build from source projections
(`staticPageSource`, `experienceSourceIdentity`, `experienceSourceSeo`,
`experienceImageAltSource`, `experienceHeadlineSource`) that use `translateSource`,
not from the request-localized projections. The HTML head and JSON-LD continue to
use `staticPageCopy` / `experienceSeo` and the primed translator.

## Consequences

- Machine bytes are identical for every visitor and safe to cache publicly.
- A Polish HTML page and its English twin share one canonical HTML URL and one page
  identity; only the prose language differs.
- The localization-enforcement test proves both halves: the features never call the
  translator, and their output stays English while Polish is primed.
- Adding a new machine surface means adding a source projection, not a language
  parameter.

## Revisit trigger

Revisit only if a machine surface must carry localized prose for a concrete
consumer requirement. That would need a cache-key design and a second canonical,
and should be treated as an architecture change.
