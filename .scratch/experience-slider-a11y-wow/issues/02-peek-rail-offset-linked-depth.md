# 02: Peek rail with offset-linked depth

Part of the [experience-slider-a11y-wow spec](../spec.md). P1 pass, part A.

**What to build:** The **Experience** slider becomes a peeking card rail on every breakpoint: slides take partial widths (roughly 86% of the viewport on mobile, 80% from the small breakpoint up) so neighbouring slides are visible on both sides, while embla's default centre alignment and trimmed-snaps containment stay untouched (no options object unless explicitly needed for clarity). Non-selected slides are dimmed and scaled — scale roughly 0.94, opacity roughly 0.60, with a ~400 ms transition — via a Tailwind class toggle driven by `selectedIndex` from ticket 01's shared state, applied to the slide wrapper (never the tilted article), with no blur, no saturation filter, and no per-frame tween or embla scroll listener. Touch gestures (`touch-pan-y` / `touch-pinch-zoom`), tilt/glare, screenshot cycling, shared-element screenshot names, and the all-slides-in-DOM SSR posture remain unchanged.

**Blocked by:** 01 - Accessible carousel semantics for both Experience sliders

**Status:** ready-for-agent

- [ ] Each slide wrapper takes a partial width at every breakpoint (≈86% mobile, ≈80% from `sm` up) while keeping the existing slide padding/gap and the `overflow-clip` viewport; the active slide sits centred.
- [ ] Neighbours visibly peek on both sides mid-list; first and last slides sit flush at the viewport edge (trimmed snaps), with no empty gutter.
- [ ] Non-selected slides carry the dim/scale class toggle (≈`scale-[0.94] opacity-60` with a ~400 ms transition on transform/opacity); the selected slide is identity; no blur, no filter, no per-frame tween; the transform is on the slide wrapper, not the inner tilted article.
- [ ] Embla options remain defaults (`align: "center"`, `containScroll: "trimSnaps"`, no loop, no non-zero start, no SSR plugin needed).
- [ ] SSR assertions are added to the existing route-surface render test: peek width classes on slide wrappers, dim/scale classes on non-selected slides only, all slides still in the SSR HTML.
- [ ] Ticket 01's semantics keep working with the peek layout: non-selected slides stay `inert` even while visible, region/live-region attributes intact, keyboard tab order skips visible-but-inert neighbours.
- [ ] Manual verification: touch swipe, vertical page scroll starting on a slide, pinch zoom on a real phone; tilt/glare, screenshot cycling, more-info modal, detail route, and shared-element screenshot morph unchanged; slide transition and dim/scale change feel coordinated; no hydration warnings.
- [ ] `npm run type-check`, `npm run lint`, and `npm test` pass.
