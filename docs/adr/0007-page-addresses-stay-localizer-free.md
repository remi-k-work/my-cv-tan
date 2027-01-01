# ADR-0007: Page addresses stay localizer-free

Status: accepted
Date: 2026-12-09
Amended: 2027-01-01

## Context

Page head, the Twins, sitemap, AI index, and the cross-surface test all need a
page's canonical path, **Canonical URL**, **Twin** path, and **Twin** URL. The
Experience family already carried those facts on `ExperiencePageReference`, but
that projection also carries a localized title and language. Static pages
carried the same address facts on `StaticPageProjection`. Sitemap and the Twins
need the address facts without translating a title, so they read the fixed
settings directly or rebuild absolute URLs from paths. The cross-surface test
rebuilt Static Twin URLs by hand.

## Decision

A **Page address** is the language-invariant projection of a page's address
facts: canonical path, **Canonical URL**, **Twin** path, and **Twin** URL. The
shared type and pairing live in `src/domain/page-addresses.ts`; each page family
keeps its own constructor beside its path convention:

- `staticPageAddress(path)` reads the authored `twinPath` from `STATIC_PAGES`.
- `experiencePageAddress(slug)` derives both paths through the experience path
  codec.

**Experience page reference** composes a Page address with the localized title
and language; `ExperiencePageProjection` adds its description and screenshot.
`StaticPageProjection` composes a Page address with its localized
copy. Page head, the Twins lifecycle, sitemap, AI index, the
**Unavailable fallback**, and the cross-surface test take the Page address where
it owns the fact. Both link builders take the absolute URL from the address.

## Considered Options

- **Give every consumer the title-carrying Experience page reference**: rejected.
  Sitemap would need a **Localizer** even though it never publishes a title, and
  Static pages would still need a parallel projection.
- **One path-keyed address table for both families**: rejected. It duplicates
  the route's own path and turns page-family knowledge into a lookup; ADR-0005
  rejects the same shape for machine documents.
- **Derive Twin paths from a rule**: rejected. Home publishes `/index.md` while
  the other Static pages append `.md`; the authored setting stays the source of
  truth.
- **Address-only Page address**: accepted.

## Consequences

- Page address is a pure projection: no `Context.Service`, no Layer, and no
  Effect runtime. `TwinDocuments` and `DiscoveryDocuments` remain the effect
  boundaries that consume it as a value.
- Sitemap and the Twins lifecycle stay localizer-free; only projections that
  publish localized copy receive a Localizer.
- `ExperiencePageReference` gains `twinUrl`; `Experience listing` reads it
  instead of recomputing.
- `staticPage` composes the Static address, so its callers share one derivation
  for path, Canonical URL, Twin path, and Twin URL.
- The Unavailable fallback receives a Canonical URL rather than a bare page
  path, so it no longer calls `absoluteUrl`.
- **Page identity** keeps its four glossary facts; it is not widened with Twin
  facts.

## Revisit trigger

Revisit if a page family publishes more than one Twin, or if a third family
cannot express its path convention through one constructor beside that
convention. Revisit the address-only split if a consumer needs a localized title
and address together from a Source projection.

## Amendment (2027-01-01)

Route page facts own choosing the **Page address** and the fallback canonical.
The pure `route-page-facts` module is the single owner that derives a route
match chain's match state plus an optional recognized route page; when the route
family is recognized, that route page carries the **Page address**. It chooses
the address through the existing page-family constructors —
`staticPageAddress` for home, education, and contact, and
`experiencePageAddress` from the requested **Experience** slug read from the
route params — while those page-family constructors remain the path-convention
owners. When leaf content is
missing or malformed, the recognized route family still yields the route's
fallback canonical from route identity, so the **Unavailable fallback**
**Page head** preserves the route's own canonical URL.

No path-keyed address table is introduced, so the rejected option above stays
rejected, and page-family path conventions are unchanged. The language-invariant
**Page address**, the localizer-free projection, and the other decisions
recorded above remain intact.
