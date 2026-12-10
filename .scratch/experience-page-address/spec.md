# Move the Experience address beside its path codec

Status: implemented
Date: 2026-12-10
Scope: Lift `experiencePageAddress` out of the localized Experience presentation projection into a dedicated domain
module, so address-only consumers (sitemap, Twins, the slug route) stop importing the module that owns the copy.
Published output, URLs, and every projection stay unchanged.

## Problem Statement

`experiencePageAddress(slug)` is a language-invariant address fact (ADR-0007): it derives a page's canonical path,
**Canonical URL**, **Twin** path, and **Twin** URL from the slug through the shared Experience path codec. It lives in
`src/features/experience/domain/page-projection.ts`, a module that also owns the localized copy builders
`experiencePageReference`, `experienceDescription`, `experiencePageProjection`, and `experienceListing`.

Every address-only consumer therefore imports the copy module:

- `src/features/discovery/domain/sitemap.ts`
- `src/features/twins/services/twin-documents.ts`
- `src/routes/{-$slug}.tsx`

ADR-0007 says each page family keeps its constructor "beside its path convention". The Static family does:
`staticPageAddress` sits beside `STATIC_PAGES` in `src/domain/pages.ts`. The Experience family does not: its path
convention is the `experiencePath` / `experienceTwinPath` codec in `src/domain/urls.ts`, a directory away from the
constructor.

## Solution

Add `src/domain/experience-address.ts` exporting `experiencePageAddress`, importing the shared pairing from
`./page-addresses` and the codec from `./urls`. Repoint the five importers at it. Leave `page-projection.ts` to publish
copy, importing the address from its new home.

The literal target — `src/domain/urls.ts` — is unavailable: hosting the address there would import `pageAddress` from
`page-addresses.ts`, which already imports `absoluteUrl` from `urls.ts`, creating a cycle the page-addresses decision
explicitly designed against. ADR-0004 justifies `src/domain/`: the seam is read by discovery, Twins, and routes —
multiple features — and its sibling codec already lives there.

This is behavior-preserving. Published metadata, JSON-LD, URLs, canonical and Twin links, statuses, headers, Twins,
sitemap, **AI index**, and fallbacks are unchanged; only a function's module and its import specifiers move.

## Implementation Decisions

- Add `src/domain/experience-address.ts` exporting `experiencePageAddress(slug): PageAddress<string>`, importing
  `pageAddress` from `./page-addresses` and `experiencePath` / `experienceTwinPath` from `./urls`. No new type;
  `PageAddress` stays in `page-addresses.ts`.
- In `page-projection.ts`, delete the `experiencePageAddress` definition and its now-unused imports (`pageAddress`,
  `experiencePath` / `experienceTwinPath`, and the `PageAddress` type), and import the address from
  `@/domain/experience-address`. Keep `experiencePageReference`, `experienceDescription`, `experiencePageProjection`,
  and `experienceListing` unchanged.
- Repoint the five importers — the slug route, sitemap, twin-documents, `-surfaces.test.ts`, and
  `cross-surface-identity.test.ts` — at the new module. The two test suites split their combined import so
  `experiencePageProjection` keeps coming from `page-projection`. No re-export shim.
- Leave the Experience path codec (`experiencePath`, `experienceTwinPath`, `slugFromTwinUrl`) in `src/domain/urls.ts`;
  the forward map and its inverse stay together.
- Leave ADR-0007 untouched: it records the placement principle, never a file, and the move makes that principle
  literal. No glossary term, no ADR, no new test file.

## Testing Decisions

A pure move changes no behavior. The cross-surface identity suite already imports `experiencePageAddress` directly and
asserts the address facts agree across **Page head**, **Twin**, sitemap, and **AI index**; it is the contract, and only
its import specifier changes. No new unit test is added — the page-addresses pass settled that a second seam would
exercise nothing the cross-surface suite cannot see.

- `src/features/__tests__/cross-surface-identity.test.ts` and `src/routes/__tests__/-surfaces.test.ts` keep their
  assertions; only the import line moves.
- `page-projection.test.ts` exercises `experiencePageProjection` and is untouched.
- Verified with `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`,
  `npm run gt:check`, and `git diff --check`.

## Out of Scope

- Relocating the Experience path codec or its inverse.
- Moving `experiencePageReference`, `experienceListing`, `experiencePageProjection`, or `experienceDescription`; they
  carry a **Localizer**.
- Changing any published output, URL, status, header, canonical, **Twin**, sitemap, or **AI index**.
- A re-export from `page-projection.ts`, a new test file, a glossary term, or an ADR.

## Further Notes

- The report's "after" diagram draws `experiencePageAddress` as its own node drawing from `domain · page-addresses +
  urls`, which is exactly this module.
- The address-only consumers still import the Experience feature for other reasons (sitemap pulls
  `experienceScreenshots`, Twins pull `experienceFromList`, the route pulls `experienceHeadline` /
  `partitionExperiences`); the win is locality and an honest seam, not a slimmer import graph.
- Surfaced by the 2026-12-10 architecture review as candidate 3, "Move the Experience address beside its path codec".
