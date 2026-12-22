Status: resolved

# 01 — Page cross-fade for the Page region

Part of the [view-transitions spec](../spec.md). Phase 1 of the adoption plan.

## What

Give every client-side navigation a short cross-fade of the **Page region**, with live **chrome**, and retire the route-level entrance animations that would double-animate under it.

## Work

1. Name the root route's `<main>` (the element with `id="main-content"` in `src/routes/__root.tsx`) as the `page` view-transition participant. Keep its id, `tabIndex`, skip-link target, and overflow clipping as-is.
2. Enable `defaultViewTransition: true` on the router factory in `src/router.tsx` (alongside the existing `scrollRestoration` and `defaultPreload: "intent"`).
3. Add a new global view-transitions stylesheet beside `src/assets/styles/slide-and-fade.css`, imported from the same entry point:
   - Live Root: `::view-transition-old(root) { display: none; }` and `::view-transition-new(root) { animation: none; }`
   - `::view-transition { pointer-events: none; }`
   - Default cross-fade timing for the `page` group (~200ms) behind `--vt-*` custom properties, easing mirroring `src/lib/motion-tokens.ts` (`smooth`, `cubic-bezier(0.22, 1, 0.36, 1)`); comment the linkage to the tokens file as source of truth.
4. Remove route-level `animate-rise` (spec decision: the cross-fade replaces the entrance):
   - `src/ui/page-grid.tsx` and `src/ui/page-title.tsx` (both the header rise and the delayed intro line).
   - `src/features/experience/ui/experience-details/index.tsx`: add an `animated` flag defaulting to `true`, gate the article's `animate-rise` on it, and update the now-stale "rise plays on the details page load and again inside the overlay" comment. `src/features/experience/ui/experience-details/skills-used.tsx` honors the flag for its chips.
   - The detail branch of `src/routes/{-$slug}.tsx` passes `animated={false}`. The modal (`src/features/modals/ui/experience-details-modal.tsx`) keeps the default — its rise stays.
   - Untouched: nav-item and lang-changer rises (chrome, first-load only) and `scroll-rise` (scroll-driven).

## Verify (production build: `vp build` + preview)

- [x] All lateral pairs (`/` ↔ `/education` ↔ `/contact`) cross-fade; header/skills stay live (float/spark do not freeze) and clickable during the fade.
- [x] Overview ↔ **Experience** page also cross-fades at this stage (directional slide is issue 02).
- [x] First paint on all four pages: instant, no leftover rise.
- [x] Modal from the overview keeps its rise-in; detail page shows no double animation.
- [x] Skip link focuses main content as before.
- [x] `npm test` stays green (no suite changes expected).

## Comments

2026-12-22 — Closed as shipped. The cross-fade, Live Root recipe, and the entrance-animation removal landed and were verified against a production build in the implementing sessions; the owner is closing the feature.
