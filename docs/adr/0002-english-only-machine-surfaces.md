# ADR-0002: Machine-readable surfaces are English source documents

Status: accepted
Date: 2026-11-30

## Context

The site publishes localized HTML and JSON-LD for readers, and a set of
machine-readable documents for crawlers, AI fetchers and citations: the Twins
(`*.md`), `llms.txt`, `sitemap.xml` and `robots.txt`.

Two policies were possible:

1. Localize every surface, so a Polish request yields Polish Markdown and indexes.
2. Keep the machine surfaces fixed to the authored English source.

Localizing machine surfaces would make their bytes depend on request headers,
requiring `Vary` and fragmenting caches. It would also make a citation's language
depend on which fetch won, and would register English-only copy in the translation
dictionary a second time.

## Decision

Twins and `llms.txt` are fixed English source documents and publish
`Content-Language: en`. `sitemap.xml` and `robots.txt` are language-neutral
protocol documents and omit that header. None of these surfaces emits `Vary` for
locale or claims a localized alternate (`hreflang`, alternate `Link` types).

The English guarantee is structural: Machine-document consumers derive required
English reads directly from `Data` with `SOURCE_LANGUAGE` and `requireData`, while
pure builders resolve source projections through `SOURCE_LOCALIZER`. The HTML head
and JSON-LD instead use the request's negotiated `Localizer`. ADR-0006 moved the
guarantee to consumer-side derivation, replacing `Data`'s earlier
`sourceExperienceList` and `sourceEducationList` members.

## Consequences

- Machine bytes are identical for every visitor and safe to cache publicly.
- Each family service builds a successful document body and its strong ETag once per runtime and reuses both; a failed build stays retryable.
- A Polish HTML page and its English twin share one canonical HTML URL and one page
  identity; only the prose language differs.
- Successful Twins remain indexable for direct machine retrieval; their HTTP
  `Link: rel="canonical"` points search engines to the HTML representation. Discovery
  documents are `noindex, follow` and never advertise themselves as page alternates.
- Behavioral tests prove that machine output stays English while Polish is primed
  and that responses do not vary with the request's language preferences.
- Adding a new machine surface means adding a source projection, not a language
  parameter.

## Revisit trigger

Revisit only if a machine surface must carry localized prose for a concrete
consumer requirement. That would need a cache-key design and a second canonical,
and should be treated as an architecture change.
