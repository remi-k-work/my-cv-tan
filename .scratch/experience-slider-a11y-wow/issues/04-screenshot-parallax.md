# 04: Screenshot parallax inside the slider rail

Part of the [experience-slider-a11y-wow spec](../spec.md). P2 pass.

**What to build:** While a slide moves through the **Experience** rail — dragged, swiped, stepped with prev/next, or jumped to with a dot — the screenshot media inside its clipped frame translates against the card's travel, so the frame pans across the picture and the rail gains depth. The screenshot layer becomes wider than its frame (roughly 115–120%) and its counter-translation is proportional to how far the slide is from the rail's centre, governed by a small fixed factor (roughly 0.10–0.15). The centred active slide sits at identity; peeking neighbours show an offset even at rest. Only the screenshot media moves — header, excerpt, and links stay stationary, and the card itself never counter-moves. The tween follows embla's reference parallax pattern on the v8 API: subscribe to `scroll`, `reInit`, and `select` in an effect, gate per-frame writes to slides currently in view, and write the layer's transform directly with no React re-render. The effect is scoped to the overview slider only; the detail route and more-info modal screenshots are unchanged. The time-driven screenshot fade cycle keeps running independently, tilt/glare stays on the article, the shared-element view-transition name stays on the clipped outer frame (not the moving layer), there is no `prefers-reduced-motion` branch (ADR-0011), no new dependency, no new translated string, and the SSR-first markup and all-slides-in-DOM posture are unchanged.

**Blocked by:** None (P0 and P1 tickets 01–03 are implemented)

**Status:** ready-for-agent

- [ ] Only the screenshot media layer moves; its wrapper is roughly 115–120% of the clipped frame's width, and it counter-translates against slide travel so the frame pans across the picture.
- [ ] The counter-translation is driven by distance from the centred snap with a fixed factor around 0.10–0.15; the centred active slide is at identity; peeking neighbours show an offset at rest; amplitude is tuned by eye without changing the approach.
- [ ] The tween uses the embla v8 reference pattern: an effect subscribes to `scroll`, `reInit`, and `select`, gates per-frame writes to slides in view, writes the layer's transform directly, and triggers no React re-render on scroll frames.
- [ ] Slide header, excerpt, links, and the whole card are untouched by parallax; the inner layer is inside the existing clipped frame, and `viewTransitionName` stays on the clipped outer frame.
- [ ] The screenshot fade cycle (`animate-fade-in-out` cycling) still runs independently; tilt/glare, `inert`, live region, peek widths, dim/scale classes, counter, and spring dot keep working.
- [ ] The effect is limited to the overview slider; the detail route and more-info modal screenshots render and behave as before.
- [ ] SSR markup is unchanged (no inline transform is server-rendered); existing SSR regression assertions for both locales still pass; no new test seam is added (a pure tween-math helper may be tested at the existing seam if one falls out).
- [ ] No `prefers-reduced-motion` branch, no new dependency, no new gt literal/dictionary change.
- [ ] Manual verification: drag, swipe, prev/next, and dot jumps move the screenshot layer opposite to slide travel; centred slide at identity; peeking neighbours offset at rest; text stationary; fade cycle intact; detail/modal unaffected; no hydration warnings or console errors.
- [ ] `npm run type-check`, `npm run lint`, `npm test`, and `npm run build` pass.
