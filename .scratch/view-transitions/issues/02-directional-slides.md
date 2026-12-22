Status: resolved

# 02 — Directional slides for overview ↔ Experience pages

Part of the [view-transitions spec](../spec.md). Phase 2. Builds on issue 01.

## What

Overview → **Experience** page slides in from the right; back out slides left. Lateral nav stays a cross-fade. Direction is decided by a pure function of **Page addresses** and applied router-wide, so browser back/forward animate too.

## Work

1. Add the pure direction resolver module (no router, DOM, or Effect imports): takes `{ fromLocation, toLocation }` pathnames, returns **transition types**.
   - `["nav-forward"]` when from is home (`/` or undefined) and to is a non-home path.
   - `["nav-back"]` when from is non-home and to is home.
   - `[]` for everything else (lateral, legacy `/exp*`, same-path, first commit).
   - Language-invariant per ADR-0007 — no Localizer.
2. Unit-test the resolver in node-mode vitest (prior art: `src/domain/__tests__/experience-address.test.ts`). Cases: `/`→`/{slug}` forward, `/{slug}`→`/` back, each lateral pair empty, `/exp` and `/exp/$` sources empty, `undefined` from-pathname empty, same-path empty.
3. Replace `defaultViewTransition: true` in `src/router.tsx` with `defaultViewTransition: { types }` wired to the resolver. The callback runs on popstate too, so back/forward carries direction from history.
4. Add type-scoped slide CSS to the view-transitions stylesheet from issue 01:
   - `html:active-view-transition-type(nav-forward)` / `(nav-back)` rules on `::view-transition-old(page)` / `::view-transition-new(page)`.
   - Recipe structure: fade-out (150ms, ease-in) then delayed fade-in (200ms, ease-out) + 60px slide (300ms, ease-in-out), smooth easing `cubic-bezier(0.22, 1, 0.36, 1)` on the slide.
   - Timings/offset behind the same `--vt-*` custom properties as issue 01.
   - Keyframes: `fade` + `slide` (translate-based) per the skill's css-recipes.

## Verify (production build)

- [x] `/` → `/{slug}`: old page exits left, detail enters from right.
- [x] `/{slug}` → `/`: reversed.
- [x] Browser back/forward between the pair replays the correct direction.
- [x] Lateral pairs still cross-fade (no type).
- [x] Legacy `/exp` link lands on the overview with a cross-fade, no console errors.
- [x] Rapid clicks: navigation stays correct; note any #8776 `AbortError` noise (known, unfixed — no wrapper per spec).
- [x] `npm test` green, including the new resolver tests.

## Comments

2026-12-22 — Closed as shipped. The direction resolver, router `types` wiring, and type-scoped slides landed and were browser-verified; the owner is closing the feature.
