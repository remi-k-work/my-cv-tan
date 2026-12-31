# 01: Move pure parallax math into the experience domain

Part of the [embla-rail-module spec](../spec.md).

**What to build:** The parallax tween helper and its maximum-offset constant move out of the Embla parallax hook into the experience domain, following the repository's domain layering convention. The parallax hook imports the domain helper, and the existing parallax math test moves to the experience domain test seam so the route-surface suite keeps only rendered surface assertions. Visitor-visible behaviour, SSR markup, parallax offsets, and runtime output are unchanged; domain and route-surface tests stay green.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] The parallax tween helper and maximum-offset constant live in the experience domain, not the Embla parallax hook module.
- [x] The parallax hook uses the domain helper and keeps the existing parallax layer attribute shared through the experience domain.
- [x] The existing parallax math test runs at the experience domain test seam; the route-surface tests retain only surface assertions and stay green.
- [x] Existing parallax offsets, SSR markup, and runtime behaviour are unchanged.
- [x] Typecheck, lint, and tests are green.

## Comments

- Implementation on 2027-01-01: moved `PARALLAX_MAX_OFFSET_PERCENT` into `src/features/experience/domain/constants.ts` and `parallaxOffsetPercent` into `src/features/experience/domain/helpers.ts`; `use-embla-parallax.ts` imports both domain modules while keeping `PARALLAX_LAYER_ATTRIBUTE` shared from the domain, and the math test moved from the route-surface suite to `src/features/experience/domain/__tests__/helpers.test.ts`. Verified `npm run type-check`, `npm run lint`, and `npm test` (58 files, 274 tests).
