# Collapse the three Embla hooks into one rail module

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

The **Experience** slider currently orchestrates three separate Embla hooks: one for navigation state, one for scroll progress, and one for screenshot parallax. Each hook repeats the same Embla subscription and cleanup lifecycle, so one slider rail registers the same events three times and the component has to coordinate three calls with different outputs.

The parallax hook also reaches into Embla internals and a DOM attribute seam from the hooks layer, and the pure parallax tween math lives inside that React hook module. As a result, the rail's reactive navigation state, its smoothed progress motion value, and its imperative parallax transforms are spread across three shallow modules instead of being owned by one rail module with one subscription and one interface.

None of this is visible to visitors today, but it makes the slider harder to reason about, harder to change safely at one seam, and inconsistent with the repository's layering conventions for hooks and domain helpers.

## Solution

Collapse the three Embla hooks into one rail module in the experience hooks layer. The module exposes one hook, `useEmblaRail`, called once by `ExperienceSlider`, returning the two reactive values the UI renders — navigation state and spring-smoothed progress — while screenshot parallax runs internally as a side effect with no returned binding.

The rail module owns one Embla subscription and cleanup. It keeps the three existing notification channels separate behind that subscription: React navigation state updates only on `reInit` and `select`, progress writes to its motion value and spring on `reInit`, `scroll`, and `select`, and parallax writes layer transforms directly on those events, still gated to slides in view on scroll and re-measured on `reInit`. No merged React state and no per-scroll-frame re-render are introduced.

The pure parallax tween math and its maximum offset move out of the hook module into the experience domain, and the existing math test moves to the experience domain test seam. The route-surface tests keep only surface assertions and stay unchanged. No visitor-visible markup, timing, or behaviour changes; no new dependency, test harness, ADR, or glossary term is introduced.

## User Stories

1. As a future maintainer, I want the **Experience** slider to call one rail hook instead of orchestrating three Embla hooks, so that the component has one rail interface to read and reason about.
2. As a future maintainer, I want the rail module to own one Embla subscription and cleanup, so that each rail does not register the same events three times.
3. As a future maintainer, I want the rail module to expose only navigation state and smooth progress to the UI, so that parallax remains an internal implementation detail with no returned binding.
4. As a future maintainer, I want the three shallow Embla hook modules deleted once their behaviour is folded in, so that there is one home for rail binding rather than three parallel modules.
5. As a future maintainer, I want navigation state, progress, and parallax to keep separate notification channels behind the single subscription, so that navigation state still re-renders only on snap changes and never on scroll frames.
6. As a future maintainer, I want navigation state to keep its existing shape and initial values, so that the slider, controls, per-slide `inert` state, counter, and live region keep working unchanged.
7. As a future maintainer, I want the single navigation-state owner to remain in the slider and still be passed to the controls, so that controls and per-slide `inert` share one source of truth.
8. As a visitor dragging or swiping the rail, I want progress and parallax to keep updating on scroll frames without React re-rendering, so that the slider stays smooth.
9. As a visitor stepping with prev/next or a dot, I want progress, navigation state, and parallax to update together exactly as they do today, so that the rail feels unchanged.
10. As a visitor, I want the progress scrubber to keep following the rail's clamped continuous scroll progress and easing through the shared snappy spring, so that its endpoints and motion are unchanged.
11. As a visitor, I want the parallax screenshot layers to keep counter-translating against slide travel, with the centred slide at identity and offsets clamped at the configured maximum, so that the depth effect is unchanged.
12. As a visitor, I want parallax layers to be re-measured on Embla re-initialisation and only updated for slides in view during scroll, so that the effect still handles a changing rail correctly and efficiently.
13. As a visitor on a single-slide rail, I want parallax to stay at identity and the scrubber to remain omitted, so that single-item panels keep their clean layout.
14. As a screen-reader user, I want the carousel region, slide groups, localized labels, polite live region, and per-slide `inert` semantics to stay unchanged, so that navigation remains accessible.
15. As a visitor, I want peek widths, non-selected dim and scale, the position counter, spring-scaled selected dot, and touch behaviour to stay unchanged, so that the visual and touch contract does not regress.
16. As a visitor, I want tilt, glare, screenshot cycling, and view-transition names to stay unchanged, so that composing effects keep working on their own elements.
17. As a visitor on the detail route or in the more-info modal, I want screenshot presentation untouched, so that parallax remains an overview-slider-only effect.
18. As a search crawler or AI fetcher, I want the server-rendered markup to keep the same slides, controls, scrubber, and static wider parallax layers with no parallax transform, so that SSR and crawler behaviour are unaffected.
19. As a visitor, I want hydration to stay deterministic and free of mismatches, so that the rail starts from the same initial navigation state and progress as before.
20. As a future maintainer, I want the rail hook to handle an unavailable Embla API through the repository's Effect `Option` idiom until it is ready, so that the undefined-API boundary stays explicit and follows ADR-0008.
21. As a future maintainer, I want the single effect to attach listeners and clean them up cleanly when the API changes or the slider unmounts, so that no duplicate or leaked subscriptions remain.
22. As a future maintainer, I want pure parallax tween math and the maximum offset constant in the experience domain rather than a React hook module, so that domain helpers and constants follow ADR-0009.
23. As a future maintainer, I want the parallax layer DOM attribute constant to stay in the experience domain shared by the screenshot presentation and the rail module, so that the markup contract stays explicit and unchanged.
24. As a reviewer, I want the parallax tween math tested at the experience domain seam alongside the existing domain tests, so that pure geometry is verified without importing a React hook module.
25. As a reviewer, I want the route-surface test suite to keep only rendered surface assertions and stay green unchanged, so that SSR semantics, scrubber markup, and slider output remain protected at the existing seam.
26. As a reviewer, I want no new component, jsdom, or browser-runtime test harness introduced, so that the refactor stays proportional to its internal scope.
27. As a reviewer, I want a manual browser verification pass over prev/next, dots, drag, scrubber spring, and parallax offsets, so that live rail behaviour is checked at the real Embla seam.
28. As a future maintainer, I want no new dependency, Embla version bump, or Embla plugin added, so that engine behaviour and the existing 8.x constraints stay intact.
29. As the site owner, I want no new translated strings or dictionary changes, so that copy and localization stay untouched.
30. As the site owner, I want no `prefers-reduced-motion` branch introduced, so that ADR-0011 remains intact.
31. As a reviewer, I want no ADR or `GLOSSARY.md` change, so that the decision history and vocabulary remain accurate for an internal module refactor that preserves behaviour.
32. As the site owner, I want no change to **Experience** data, schemas, URLs, content, **Surface** outputs, or SEO/GEO behaviour, so that the refactor is invisible outside the slider internals.
33. As a future maintainer, I want the candidate to stay local to the experience feature with no new shared abstraction or runtime boundary, so that the collapse does not create a broader framework seam.

## Implementation Decisions

### Rail module and interface

- Collapse the three Embla hooks into one rail module in the experience hooks layer, exposing one hook `useEmblaRail` that takes the optional Embla API and returns `{ navigationState, smoothProgress }`.
- `ExperienceSlider` calls the rail hook once and passes navigation state to the controls as before; parallax runs inside the hook as a side effect and returns nothing.
- Delete the three separate Embla hook modules and their exports once their behaviour is folded in.
- Keep the module inside the experience feature; no new shared abstraction, dependency, runtime boundary, or context tag is introduced.

### Single subscription, separate channels

- One effect owns one set of Embla listeners for `reInit`, `select`, and `scroll`, plus one cleanup that removes all of them.
- Navigation state remains a React state value with the same fields and initial values as today; it updates only on `reInit` and `select`, never on scroll frames.
- Progress remains a motion value updated on `reInit`, `scroll`, and `select` from Embla's clamped scroll progress (0 to 1), smoothed through the shared snappy spring token; it triggers no React state update or re-render per scroll frame.
- Parallax remains an imperative effect: it resolves each slide's layer through the shared DOM attribute, writes inline `translateX` transforms directly, re-measures layers on `reInit`, and gates scroll-frame writes to slides in view. It uses no React state.
- The hook handles an absent Embla API through `Option` until the API is available and attaches the single effect when the API changes, preserving the existing guard shape from ADR-0008.
- All existing slider behaviour, geometry, class names, SSR markup, and initial rendered state stay unchanged.

### Parallax domain boundary

- Move the pure parallax tween helper and its maximum offset constant out of the hook module into the experience domain, following ADR-0009's rule that pure helpers and constants live in the domain layer.
- Keep the parallax layer DOM attribute constant in the experience domain shared by the screenshot presentation and the rail module.
- Use Effect modules for value operations in edited and new code, per ADR-0008.
- The rail module keeps both the DOM attribute query seam and Embla's internal engine access for the reference parallax tween, encapsulated inside the module; no refs are threaded through the slide or screenshot components and no public-API approximation is introduced.

### Preserved boundaries and records

- No new dependency, Embla version bump, or Embla plugin; no new translated strings; no `prefers-reduced-motion` branch.
- No ADR and no `GLOSSARY.md` change: this is an internal refactor that preserves the existing rail and scroll contract, and the earlier slider decision to keep progress out of navigation state is preserved behaviourally through separate channels.
- Existing route-surface SSR tests and their assertions stay unchanged.

## Testing Decisions

- **What makes a good test:** assert external behaviour through existing module seams, not internal hook wiring or implementation details; prefer the highest existing seam and add no new test infrastructure.
- **Domain seam — parallax math:** the existing parallax tween math test moves to the experience domain test seam alongside existing domain helper tests, importing the pure helper and maximum offset from the experience domain rather than the deleted hook module. Prior art: the existing experience domain helper tests.
- **Route-surface seam — rendered surface:** the existing route-surface SSR tests stay unchanged and keep covering carousel semantics, labels, `inert`, live region, peek/dim classes, counter, scrubber markup, single-item omission, and SSR posture. The parallax math unit test is removed from that suite so it keeps only surface assertions.
- **No new harness:** no component, jsdom, or browser-runtime tests for the rail hook are added.
- **Manual verification:** run the existing suite, type-check, lint, and build; then verify in a browser that prev/next, dots, drag, swipe, scrubber spring, parallax offsets, single-slide panels, and detail/modal surfaces behave unchanged with no hydration warnings or console errors.

## Out of Scope

- Changing Embla version, adding Embla plugins, or adding any dependency.
- Changing peek widths, dim/scale, counter formatting, dot spring, scrubber styling, parallax tuning values, or the parallax tween formula.
- Changing touch behaviour, tilt/glare, screenshot cycling, view-transition naming, or the detail route and more-info modal screenshot presentation.
- Adding `prefers-reduced-motion` handling, hidden text, cloaking, user-agent sniffing, or server-rendered parallax transforms.
- Changing Experience data, schemas, URLs, content, Surface outputs, translated strings, or SEO/GEO behaviour.
- Introducing a new shared runtime abstraction, a new context tag, or client-mount test infrastructure.
- Revisiting other architecture candidates such as Page-head caching, publication memoization, or the Typewriter work.

## Further Notes

- This spec came from the architecture review candidate "Collapse the three Embla hooks into one rail module", followed by the grilling decisions on scope, the single rail-hook interface, separate notification channels, the parallax seam, moving pure math to the domain, and the testing and record boundaries.
- The three Embla hooks are consumed only by the **Experience** slider; no other feature depends on their exports.
- The route-surface suite currently imports the parallax math from the hook module; that import moves to the experience domain as part of the change.
