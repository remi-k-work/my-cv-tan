# 02: Collapse the three Embla hooks into one rail module

Part of the [embla-rail-module spec](../spec.md).

**What to build:** One `useEmblaRail` hook in the experience hooks layer owns a single Embla subscription and cleanup for the slider rail. `ExperienceSlider` calls it once and receives only navigation state and spring-smoothed progress; screenshot parallax runs internally as a side effect with no returned binding. The three separate Embla hook modules are deleted. Navigation state, progress, and parallax keep their separate notification channels: navigation state updates only on `reInit` and `select`, progress writes to its motion value and spring on `reInit`, `scroll`, and `select` with no React re-render per scroll frame, and parallax writes layer transforms directly, gated to slides in view on scroll and re-measured on `reInit`. All slider, scrubber, parallax, accessibility, and SSR behaviour stays unchanged.

**Blocked by:** 01 (move pure parallax math into the experience domain)

**Status:** implemented

- [x] One `useEmblaRail` hook in the experience hooks layer owns one Embla subscription and cleanup; `ExperienceSlider` calls it once and receives `{ navigationState, smoothProgress }`; parallax runs internally with no returned binding.
- [x] The three separate Embla hook modules and their exports are deleted.
- [x] Navigation state, progress, and parallax keep separate notification channels with their existing event handling, initial values, responsive geometry, and no per-scroll-frame React re-render.
- [x] Parallax keeps the shared DOM attribute query and Embla internal-engine tween encapsulated inside the rail module, with no refs threaded through slide or screenshot components.
- [x] Existing slider markup, SSR output, carousel semantics, live region, `inert` state, peek/dim classes, counter, spring dots, scrubber behaviour, tilt/glare, screenshot cycling, and view transitions remain unchanged.
- [x] Existing route-surface tests stay green unchanged; typecheck, lint, and tests are green.
- [x] Manual browser verification covers prev/next, dots, drag, swipe, scrubber spring, parallax offsets, single-slide panels, and detail/modal surfaces with no hydration warnings or console errors.

## Comments

- Implementation on 2027-01-01: added `src/features/experience/hooks/use-embla-rail.ts` exporting `useEmblaRail` and its `EmblaNavigationState`/`EmblaRail` types. One effect registers one `reInit`/`select`/`scroll` listener set and cleanup; `reInit` updates navigation state, progress, and re-measures/parallax tweens, `select` updates navigation state, progress, and parallax, and `scroll` updates progress and view-gated parallax only. `ExperienceSlider` now calls `useEmblaRail` once and consumes `{ navigationState, smoothProgress }`. Deleted `use-embla-select.ts`, `use-embla-progress.ts`, and `use-embla-parallax.ts`. Verified `npm run type-check`, `npm run lint`, `npm test` (58 files, 274 tests), and `npm run build`; route-surface tests unchanged. Headless Chrome against the production preview verified prev/next, dots, mouse drag, touch swipe, scrubber spring, parallax offsets, detail route, modal without parallax layers, and a temporary single-slide portfolio data variant (no scrubber, two-row layout, identity parallax), with no console errors, exceptions, or hydration warnings (data files restored after verification).
