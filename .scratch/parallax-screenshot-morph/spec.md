# Clean shared-screenshot morph under parallax

Status: ready-for-agent
Date: 2026-12-30
Scope: Fix the overview-to-detail **Shared element** morph for an **Experience** screenshot after the slider parallax effect introduced a permanent crop on the overview card. Keep the morph, replace per-slug screenshot names with per-kind static names on the selected slide and detail page, hide the old cropped snapshot, align the morph timing with the directional page slide, extend the existing SSR naming assertions, and reconcile the affected view-transitions and experience-slider documentation. No change to the parallax mechanism, the **Page region** transition, the modal, or the documented back-navigation caveat.

## Problem Statement

Before the screenshot parallax effect, navigating from an **Experience** slide on the overview to its detail page produced a clean **Shared element** morph: the overview card screenshot and the detail screenshot showed the same full 16:9 framing, so the browser's default crossfade between the old and new snapshots during the box morph was invisible and the panel read as one continuous object moving deeper into the page.

Parallax changed the overview side of that pair. At rest, the active overview slide now shows only a centre crop of its screenshot — the media layer is larger than the clipped frame and uses cover fitting — while the detail page still shows the uncropped screenshot. During forward navigation the browser crossfades the old cropped snapshot with the new full snapshot while morphing the box between their positions, producing a double-exposed, zoom-ghosting artefact through the middle of the transition. The screenshot morph also still runs on the browser's short default timing rather than the directional page-slide timing, so it settles early while the page is still moving. In addition, every slide screenshot on the overview currently carries its own per-**Experience** view-transition name, so non-matching screenshots create extra old-only or new-only transition participants on every navigation, even though only the selected slide can be navigated from.

The user-facing problem: opening an **Experience** from the overview no longer feels like the same screenshot moving into place; the screenshot visibly ghosts and jumps during the page transition, which undercuts the continuity the view transitions were built to provide.

## Solution

Keep the screenshot **Shared element** morph, but make the old and new snapshots participate one at a time and move together with the page transition:

1. **Per-kind static shared names.** The selected slide of each overview slider and the detail page share a static screenshot name keyed by **Experience kind** — one name for **Employment**, one for **Portfolio project**. Only the selected slide of each slider carries its kind's name; non-selected slides carry none; the modal continues to suppress the name. This keeps every mounted name unique on the two-slider overview, removes the extra per-slug participants, and gives the view-transitions stylesheet exact names to target.
2. **Clean glide instead of ghosted crossfade.** For both screenshot names, hide the old screenshot snapshot and disable the new snapshot's default fade, while styling the morph group with the existing directional slide duration and smooth easing tokens. The new full detail screenshot glides from the active slide's card slot to its detail position while the old **Page region** snapshot continues its normal directional exit behind it.
3. **Verification and documentation.** Extend the existing SSR naming assertions for both kinds, update the view-transitions spec/issue and the experience-slider P2 wording that previously said shared-element naming was untouched, and verify the forward morph against a production build/preview. The documented back-navigation caveat (the carousel remounts at its first slide, so the reverse morph can target a different panel) stays accepted and out of scope.

## User Stories

1. As a visitor opening an **Experience** from the overview, I want its screenshot to glide cleanly from the slide to its detail position, so that the transition reads as the same project going deeper rather than a ghosted crossfade.
2. As a visitor navigating from an **Employment** slide, I want the clean screenshot glide to work for that slider, so that the primary career entries keep their continuity.
3. As a visitor navigating from a **Portfolio project** slide, I want the clean screenshot glide to work for that slider too, so that both overview sliders behave consistently.
4. As a visitor mid-transition, I want to see the full detail screenshot rather than the old cropped overview screenshot double-exposed over it, so that logos and screenshot text do not ghost.
5. As a visitor mid-transition, I want the incoming screenshot to travel at the same pace as the directional page slide, so that the screenshot does not finish moving early while the page is still sliding.
6. As a visitor mid-transition, I want the screenshot motion to use the site's existing smooth easing family, so that the shared element feels like part of the same motion language as the page transition.
7. As a visitor, I want the old **Page region** snapshot to keep its normal fade/slide behind the screenshot, so that the rest of the page transition is unchanged.
8. As a visitor, I want the screenshot panel to stop morphing once it reaches its detail position, so that the detail page settles cleanly without a late jump.
9. As a visitor opening the **Experience** modal on the overview, I want the modal's screenshot to remain unnamed for view transitions, so that no duplicate view-transition name is mounted while the slider is underneath.
10. As a visitor, I want only the selected slide of each overview slider to carry a screenshot view-transition name, so that peeking and non-selected slides do not create stray transition participants.
11. As a visitor on the overview, I want the two selected slides to have distinct names for their kinds, so that the browser never sees two mounted elements with the same view-transition name.
12. As a visitor loading the overview on first paint, I want the first slide of each slider to be the named one, matching the server-rendered selected state, so that hydration stays deterministic and there is no attribute flicker.
13. As a visitor changing slides with prev/next, dots, swipe, or drag, I want the shared screenshot name to move to the newly selected slide, so that navigating from whichever slide is active shares the correct panel.
14. As a visitor opening a detail page directly, I want its screenshot to carry the name matching its **Experience kind**, so that a later navigation can relate it to the matching overview slider.
15. As a visitor navigating back from detail to overview, I want the documented existing caveat to remain unchanged rather than introducing new carousel state restoration, so that the primary forward journey stays the focus and nothing else regresses.
16. As a visitor moving laterally between the overview, education, and contact pages, I want the plain page cross-fade to remain unchanged, so that top navigation still implies no false depth.
17. As a visitor on a browser without the View Transition API, I want navigation to remain instant and fully functional, so that the enhancement never gates content.
18. As a visitor, I want the screenshot parallax pan, screenshot cycling, tilt/glare, peek layout, dim/scale, counter, dots, and scrubber to keep working, so that fixing the morph does not disturb the slider experience.
19. As a screen-reader or keyboard user, I want the carousel region/slide semantics, inert state, live region, focus order, and focus-visible styling to stay unchanged, so that the visual transition fix has no accessibility impact.
20. As a visitor, I want the modal and detail page screenshots to keep their existing visual presentation, so that only the view-transition participant naming and styling change.
21. As the site owner optimised for SEO/GEO, I want all **Experience** slides to remain in the server HTML with deterministic markup, so that crawlers and hydration are unaffected.
22. As the site owner, I want no new dependencies, translated strings, or test infrastructure, so that the fix stays small and contained.
23. As the site owner, I want no `prefers-reduced-motion` branch added, so that ADR-0011 stays true.
24. As a future maintainer, I want the reopened screenshot naming decision recorded in the view-transitions documentation and the experience-slider P2 wording reconciled, so that the codebase no longer claims shared-element naming was untouched by parallax.
25. As a future maintainer, I want the existing SSR render test to relate the detail screenshot name to the active overview slide of the same kind, so that a naming drift between surfaces fails automatically.
26. As a future maintainer, I want the SSR test to cover both **Employment** and **Portfolio project** kinds and confirm the modal suppression, so that the duplicate-name trap cannot regress.
27. As a future maintainer, I want the CSS rules for both shared names to live alongside the other view-transition rules and reuse the existing timing/easing custom properties, so that timing stays tunable in one place.
28. As a future maintainer, I want the production-build verification matrix recorded, so that the visual morph is checked where view transitions actually run.
29. As a visitor, I want the screenshot morph to remain a browser-native **Shared element** rather than a new scripted animation, so that the site keeps its progressive-enhancement posture.
30. As the site owner, I want the known back-navigation caveat and other parked transition ideas left out of scope, so that this change stays a focused fix for the forward morph regression.

## Implementation Decisions

- **Root cause is framing mismatch during the default morph, not a broken View Transition API.** The overview active slide's parallax layer is larger than its clipped frame and uses cover fitting, so its view-transition snapshot is a permanent centre crop; the detail screenshot is uncropped. The browser's default **Shared element** animation crossfades the old and new snapshots while morphing the box, turning the framing difference into double exposure/zoom ghosting. The stylesheet currently has no screenshot-specific view-transition rules.
- **Naming: two static names keyed by Experience kind.** Use `experience-shot-employment` and `experience-shot-portfolio`. The selected slide of each overview slider carries its kind's name; non-selected slides carry no view-transition name. The detail page's screenshot carries the name for its own Experience kind. The modal keeps suppressing the name through its existing shared-element opt-out. Server render names the first slide of each slider (initial selected index), and client selection changes move the name accordingly. This intentionally reopens the per-Experience `shot-{slug}` naming recorded in the view-transitions spec/issue 03; a single shared static name would duplicate across the two simultaneously selected overview slides and recreate the duplicate-name trap.
- **Morph styling: one visible snapshot and page-synced timing.** For both screenshot names, hide the old screenshot snapshot and disable the new snapshot's default fade, then style the morph group with the existing directional slide duration (`--vt-duration-slide`, currently 560ms) and smooth easing (`--vt-ease-smooth`). The **Page region** old/new rules, live-root recipe, chrome rules, and skills-rail rules stay unchanged. This makes the incoming full screenshot the only screenshot snapshot gliding between the two boxes, timed with the directional page slide rather than the browser default.
- **Scope of naming change:** the screenshot presentation component derives its shared name from the Experience kind when sharing is enabled; the slide passes sharing only for the selected slide; the detail page keeps sharing enabled; the modal disables it. No per-slug view-transition names remain on screenshots.
- **Documentation reconciliation:** update the view-transitions spec and issue 03 to record the per-kind static naming (the documented back-navigation caveat remains accepted), and update the experience-slider P2 spec/ticket wording that said shared-element naming stayed untouched. The **Shared element** glossary definition still holds and needs no wording change.
- **Unchanged:** the parallax layer geometry/travel and its tuning constant, the detail page's full uncropped screenshot, the modal's suppressed name and rise animation, all P0/P1/P2/P3 slider behaviour (including SSR all-slides-in-DOM), router transition types/direction resolver, the **Page region** animations, lateral navigation, and all machine documents.
- **No new dependencies, translated strings, test harness, or `prefers-reduced-motion` branch** (ADR-0011). The fix stays a markup naming change plus view-transition CSS plus test/doc updates.

## Testing Decisions

- **What makes a good test here:** assert the external SSR markup contract — which elements carry which view-transition names and that surfaces relate correctly — rather than component props, internal helper names, or CSS implementation details.
- **One existing seam:** extend the route-surface SSR render test that already relates the detail screenshot's shared name to the modal's suppressed name. Add assertions that:
  - the default detail render carries the name matching its Experience kind;
  - the overview render names exactly one screenshot per slider, using the two distinct per-kind names, and that selected slides are the named ones;
  - non-selected slides carry no view-transition name;
  - the modal render still suppresses the screenshot name;
  - both **Employment** and **Portfolio project** kinds are covered, with the detail name read from one surface and related to the overview surface rather than restating a separate literal copy.
- **No new automated seam for visual behaviour:** the morph timing, ghost-free glide, old-snapshot hiding, and direction behaviour are CSS/browser effects; per the view-transitions spec's testing decision they stay manually verified against a production build/preview (no browser-mode test harness).
- **Manual verification matrix (production build + preview):**
  1. Forward overview → detail from an **Employment** slide and from a **Portfolio project** slide: the screenshot glides cleanly from the active card slot to the detail position with no double-exposed ghost, zoom jump, or late settle; timing matches the directional page slide.
  2. Old **Page region** fade/slide continues behind the gliding screenshot; chrome stays live.
  3. Open the **Experience** modal on the overview and inspect view-transition names: no duplicate names mounted.
  4. Change the selected slide with prev/next, dot, and drag, then navigate forward: the newly selected slide's screenshot participates and non-selected slides do not.
  5. Back navigation behaves as the documented caveat allows (no new regression); lateral navigation still cross-fades; direct detail visits render normally.
  6. No hydration warnings, console errors, or accessibility/semantic regressions.
- **Existing suite, `type-check`, `lint`, and `build` stay green.** No new test infrastructure or translation dictionary changes.

## Out of Scope

- Restoring the previously selected slide on back navigation, or otherwise changing the documented back-navigation reverse-morph caveat.
- Removing or retuning the overview parallax crop/travel, or making the detail screenshot match the overview crop.
- Redesigning the **Page region** transitions, router transition types, live-root recipe, or chrome/skills-rail transition rules.
- Changing other **Shared element** participants (nav active glow, skills rail) or adding new shared elements.
- React's `<ViewTransition>` component, browser-mode tests, Playwright, or any new test harness.
- `prefers-reduced-motion` handling of any kind (ADR-0011).
- New dependencies, translated strings, modal/lightbox changes, or changes to **Machine documents**/discovery surfaces.
- Further slider effects or parked motion ideas (staggered entrance, coverflow, velocity/skew, drag-free marquee).

## Further Notes

- Evidence from investigation (2026-12-30): overview active frame measured ~366.8×206.3 showing a ~550.2×309.5 parallax layer at identity with cover fitting (~1.5× centre crop); detail frame ~872×490.5 showing the full image with no layer. Headless Chrome screencast frames showed double-exposed screenshot content mid-transition. Injecting a hidden old screenshot snapshot and disabled new fade for the shared name removed the ghost in the forward capture, with the new detail screenshot gliding from the card slot while the old page snapshot faded behind.
- The view-transitions stylesheet currently has no screenshot-specific rules; the browser default **Shared element** timing is shorter than the directional slide, so the screenshot settled early while the page was still moving. CSS cannot target a `shot-*` name prefix — only exact names or `*` — which is why the per-kind static names are part of the fix.
- Issue 03's known caveat already documents that back navigation can reverse-morph to a different panel because the carousel remounts at its first slide and that other visible panels cross-fade on default timing. Forward navigation was the primary journey and was clean before parallax; this fix restores that forward clean glide and also removes the 15 extra per-slug screenshot participants from the overview.
- The experience-slider P2 spec originally promised that shared-element naming stayed untouched; this follow-up deliberately amends that wording and should be updated together with the view-transitions spec/issue 03 when implemented.
- Verification must use a production build/preview per issue 03 and the view-transitions spec; the new ticket's acceptance criteria include the documentation reconciliation.
