# Narrow Page identity to the facts it publishes

Status: implemented
Date: 2026-12-09
Scope: Keep **Page identity** exactly the four glossary facts and stop bundling Surface facts into the family projections. The **Page head** stops deriving the Static page copy it never publishes, and the wide Experience projection gets an honest name. Published heads, Twins, JSON-LD, sitemap, and **AI index** stay unchanged.

## Problem Statement

The original architecture review targeted **Page identity** for carrying Surface facts. The **Page address** work already achieved the headline: `PageIdentity` in `src/domain/models.ts` is exactly the glossary's four facts — **Canonical URL**, title, description, and language. What remains is narrower:

- **Static page projection** bundles `type` and `lead` beside the identity and the address. The **Page head** calls `staticPage(path, localizer)` for the identity and address, but never publishes `type` or `lead`; the Twin is the only consumer of those copy facts. The Page head therefore translates `lead` on every render and discards it.
- **Experience page identity** carries the authored **Experience** value and its screenshot beside the four facts. Every consumer (Page head, Experience **Twin**, tests) uses the whole bundle, so unlike the Static case there is no second consumer with a narrower need. The defect is the name: `ExperiencePageIdentity` claims "identity" for a value that is a wider projection.

The published behavior is correct. The problem is locally: one interface is wider than one of its consumers, and one name overstates what it holds.

## Solution

- Keep `PageIdentity` as the four glossary facts and the shared seam.
- **Static page**: add `staticPageIdentity(pagePath, localizer)` returning just the four `PageIdentity` facts. The **Page head** pairs it with `staticPageAddress(pagePath)` for the canonical and Twin links. `staticPage` stays the full copy projection for the **Twin** and composes the narrow one, so identity has one derivation.
- **Experience**: rename `ExperiencePageIdentity` / `experiencePageIdentity` to `ExperiencePageProjection` / `experiencePageProjection`. Keep the bundle, because every consumer uses it; the rename makes `PageIdentity` the only thing named "identity".

This is behavior-preserving. Published metadata, JSON-LD, Twins, sitemap, **AI index**, statuses, and headers remain the same. ADR-0003 governs (a pure projection, no state or I/O). No ADR is added because this is a reversible, unsurprising rename and split.

## User Stories

1. As a visitor, I want every page to publish the same metadata and structured data, so that the refactor is invisible.

2. As a maintainer, I want `PageIdentity` to mean exactly the four glossary facts everywhere, so that the term and the module agree.

3. As a maintainer, I want the Page head to receive only the identity and address it publishes, so that it does not translate a Static page `lead` it discards.

4. As a maintainer, I want `staticPage` to stay the copy projection for the Twin, so that the Twin keeps `type` and `lead` without re-reading settings.

5. As a maintainer, I want one identity derivation per page family, so that `staticPage` and the Page head cannot disagree about a Static page's title, description, or canonical.

6. As a maintainer, I want the wide Experience value named a projection, so that no value called "identity" carries the Experience dataset or its screenshot.

7. As a maintainer, I want the Experience projection kept as one bundle, so that its callers do not reassemble `experience` and `screenshot` by hand.

8. As a test author, I want the existing head, Twin, page-identity, and cross-surface suites to pin output, so that no new test file is needed.

9. As a reviewer, I want all published output frozen, so that this refactor hides no SEO/GEO behavior change.

10. As a future contributor, I want no Effect service or new ADR, so that pure projections stay plain TypeScript.

## Implementation Decisions

- Keep `PageIdentity` in `src/domain/models.ts` unchanged: `canonical`, `title`, `description`, `language`.

- Add `staticPageIdentity(pagePath, localizer): PageIdentity` to `src/domain/pages.ts`. It takes the canonical from `staticPageAddress(pagePath)`, translates `title` and `description` from `STATIC_PAGES[pagePath]`, and carries the localizer's language.

- `staticPage(pagePath, localizer)` stays and returns `StaticPageProjection`. It composes `staticPageIdentity(pagePath, localizer)`, spreads `staticPageAddress(pagePath)` for the address facts, and adds `type` and the translated `lead` from `STATIC_PAGES[pagePath]`. `StaticPageProjection` keeps its current shape.

- The **Page head** Static branch uses `staticPageIdentity` and `staticPageAddress` instead of `staticPage`. It no longer derives `type` or translates `lead`. `pageGraph` and the social card receive the identity as before; `buildPageHead` receives the address as before.

- Rename `ExperiencePageIdentity` to `ExperiencePageProjection` in `src/features/experience/domain/models.ts`. It keeps its shape: `ExperiencePageReference` plus `description`, `experience`, and `screenshot`.

- Rename `experiencePageIdentity` to `experiencePageProjection` in `src/features/experience/domain/page-identity.ts`. `experiencePageReference` and `experienceListing` are unchanged.

- Update the Experience projection call sites: `src/features/document-head/domain/page-heads.ts`, `src/features/twins/domain/experience.ts`, `src/features/twins/services/twin-documents.ts`, `src/features/experience/domain/__tests__/page-identity.test.ts`, `src/features/twins/domain/__tests__/twins.test.ts`, and `src/features/__tests__/cross-surface-identity.test.ts`.

- Do not change `staticPageAddress`, `STATIC_PAGES`, `experiencePageReference`, `experienceListing`, the Twin builders' output, the Page head output, `PageGraphContent`, the Page type dispatch, the sitemap, the **AI index**, or the Discovery entry projection.

- Do not split the Experience projection into a narrow identity plus separately selected dataset/screenshot; every consumer uses the whole bundle.

- Do not add an Effect service, Layer, runtime dependency, or ADR. ADR-0003, ADR-0004, ADR-0005, ADR-0006, and ADR-0007 remain unchanged.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. For this change that is the published **Page head**, **Twin**, and **Structured-data graph**, with the cross-surface identity suite as the agreement seam.

- Keep the page-identity suite: it already asserts the four facts, the address facts, the localized title, and the screenshot through `experiencePageProjection`.
- Keep the page-heads suite: it pins the complete Static social card and localization sentinels.
- Keep the Twins suite: it pins the Experience Twin facts and body.
- Keep the cross-surface identity suite: it pins agreement across head, graph, Twin, sitemap, and **AI index**.
- No new test file is added. No producer of published output is mocked.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check` (no copy or translation-catalog moves)
- `npm run build`
- `git diff --check`

## Out of Scope

- Splitting `ExperiencePageProjection` into a narrow identity plus separately selected `experience` and `screenshot`.
- Changing `PageIdentity`'s four facts, `StaticPageProjection`, or `ExperiencePageReference`.
- Changing published metadata, JSON-LD values, URLs, copy, statuses, headers, Twins, sitemap, or **AI index**.
- Renaming `experiencePageReference` or `experienceListing`.
- The remaining architecture candidate (deriving `PageData` from `Data`).
- Adding an Effect service, Layer, runtime dependency, or new ADR.
- Reopening the **Page address** glossary entry, ADR-0007, or the completed Page address, Page type, and Discovery entry specs.
- Implementing a ticket before this spec and its ticket breakdown are approved.

## Further Notes

- **Page identity** is already the four glossary facts; this pass is a locality and naming cleanup, not a redefinition of the term.

- The Static split follows real consumer use: the Page head needs identity and address, the Twin needs identity, address, and copy. The Experience split would not, because its consumers all use the whole bundle.

- `staticPageIdentity` takes the canonical from `staticPageAddress`, so the narrow and wide Static builders cannot disagree about the address.

- Revisit if an Experience consumer appears that needs only the four facts, or if a Static page consumer needs the copy without the identity.

- The rename updates ADR-0007's vocabulary (`ExperiencePageIdentity` → `ExperiencePageProjection`); the ADR's decision is unchanged, and no new ADR is added.
