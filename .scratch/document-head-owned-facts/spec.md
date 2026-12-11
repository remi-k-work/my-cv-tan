# Let the document-head feature own its graph identity and default social card

Status: implemented
Date: 2026-12-11
Scope: Move the Structured-data graph's `@id` fragments and the default Social card image out of the shared `src/domain/site.ts` and into the document-head modules that build and publish them. Published output is unchanged.

## Problem Statement

`src/domain/site.ts` is the repository's shared site-facts module: its exports are read by several features. Four facts are not shared:

- `WEBSITE_ID`, `PERSON_ID` are read only by `document-head` (`structured-data.ts` and `page-graphs.ts`).
- `EXPERIENCE_LIST_ID`, `PORTFOLIO_LIST_ID` are read only by `page-graphs.ts`.
- `GLOBAL_SOCIAL_IMAGE` is read only by `page-head.ts` (and its characterization test).

ADR-0004 places a shared fact in `src/domain` only when two different features read it. These five facts are single-feature, so the shared module advertises a wider interface than any caller uses: a reader has to know the graph is JSON-LD-specific and the image is the head's default before deciding whether the fact belongs to them.

## Solution

- Move `WEBSITE_ID` and `PERSON_ID` into `src/features/document-head/domain/structured-data.ts`, beside `siteNodes`, the only graph that names those entities.
- Move `EXPERIENCE_LIST_ID` and `PORTFOLIO_LIST_ID` into `src/features/document-head/domain/page-graphs.ts` as private constants, beside `experienceCollections`, their only reader.
- Move `GLOBAL_SOCIAL_IMAGE` into `src/features/document-head/domain/page-head.ts`, beside `GLOBAL_SOCIAL_IMAGE_ALT` and the `socialCardMeta` builder that publishes it. It now derives its URL through the shared `absoluteUrl` helper instead of interpolating `SITE_URL`.

`src/domain/site.ts` keeps only the facts two or more features read. No runtime value, URL, JSON-LD node, metadata tag, or link changes.

## Implementation Decisions

- `WEBSITE_ID`/`PERSON_ID` stay exported from `structured-data.ts`; `page-graphs.ts` imports them through its existing `./structured-data` edge, so no new dependency appears.
- The two collection fragments are private to `page-graphs.ts`; no other module reads them.
- `GLOBAL_SOCIAL_IMAGE` keeps its name and shape. It derives from `absoluteUrl("/opengraph-image.jpg")` and the still-shared `SOCIAL_IMAGE_SIZE`; `SITE_URL` and `SOCIAL_IMAGE_SIZE` remain in `src/domain/site.ts` because other features read them.
- No ADR and no glossary term: the move makes ADR-0004's existing locality rule literal.

## Testing Decisions

A behavior-preserving move is pinned by the existing suites; no test file or case is added or removed. Only the import specifier of the two moved constants changes.

- `cross-surface-identity.test.ts` imports `GLOBAL_SOCIAL_IMAGE` from `page-head.ts` and keeps every Open Graph and Twitter image assertion.
- `page-graphs.test.ts` imports `PERSON_ID`/`WEBSITE_ID` from `../structured-data` and keeps every `@id` and composition assertion.

## Verification

`npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm run build`, and `git diff --check`.
