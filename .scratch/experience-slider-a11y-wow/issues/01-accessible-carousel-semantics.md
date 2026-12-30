# 01: Accessible carousel semantics for both Experience sliders

Part of the [experience-slider-a11y-wow spec](../spec.md). P0 pass.

**What to build:** Both overview **Experience** sliders become conforming non-auto-rotating carousels on the current embla 8.6.0 engine, server-first. Each slider's grid wrapper is a region with a localised "carousel" role description, named through `aria-labelledby` pointing at its own visible **SliderPanel** caption heading so the two sliders have distinct names. Each slide wrapper is a group with a localised "slide" role description and a localised "N of M" accessible name. The navigation-state subscription is owned once by the slider and shared with the controls component (the controls no longer call the hook themselves), and its `selectedIndex` drives `inert` on every non-selected slide so off-screen links and buttons leave the tab order and accessibility tree — the SSR HTML already carries `inert` on all non-first slides. A visually-hidden `aria-live="polite"` region announces the localised "N of M" position of the current slide without announcing the initial mount. New localised strings (carousel, slide, "N of M") are added through the gt tagged-template workflow for English and Polish and the committed dictionaries are regenerated. No visual change.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The slider grid wrapper carries `role="region"`, a localised `aria-roledescription` for "carousel", and `aria-labelledby` referencing the visible panel caption heading id passed down from **SliderPanel**; the two overview sliders therefore have distinct names and unique heading ids.
- [ ] Each embla slide wrapper (not the inner article) carries `role="group"`, a localised `aria-roledescription` for "slide", a localised `aria-label` "N of M", and `inert={index !== selectedIndex}` using React 19's boolean `inert`; no `aria-hidden` is added alongside it.
- [ ] The navigation-state hook is called once in the slider component and its state is passed as a prop to the controls component; the controls no longer call the hook; `selectedIndex` drives both controls and per-slide `inert` from the single subscription.
- [ ] A visually-hidden `sr-only` element with `aria-live="polite"` sits beside the viewport (not inside an inert element) and renders the localised "N of M" of the current slide; `aria-live` is not placed on the slides container or the dot list; the initial render is not announced.
- [ ] Localised strings exist in the en and pl dictionaries (carousel, slide, "N of M"); `gt:validate` and the translation-coverage test pass; no hardcoded English strings remain in the rendered slider markup for either locale.
- [ ] Prev/next and dot buttons keep their native button semantics, existing localised labels, `aria-current` on dots, disabled handling, and the global `:focus-visible` outline; unchanged; no arrow-key handling and no focus movement on control activation.
- [ ] The SSR HTML for the overview route renders all **Experience** entries and carries the region, slide roles/labels, `inert` on non-first slides, and the live region; client hydration starts from the same `selectedIndex: 0` state with no mismatch.
- [ ] The stale "controls re-render without the viewport re-rendering" comment is updated to describe the single shared navigation-state flow (viewport re-renders on snap changes, not scroll frames).
- [ ] SSR markup assertions are added to the existing route-surface render test for both locales: two regions with distinct `aria-labelledby` ids, slide group roles/labels, `inert` only on non-first slides, live region, all entries still in SSR HTML, existing `Dot`/`SlideHeader` assertions still passing.
- [ ] Manual verification matrix documented and checked: keyboard-only tab pass (off-screen slide content unreachable, activation does not move focus, disabled prev skipped, focus-visible ring), screen-reader spot check (region name + "carousel", group + "N of M" + "slide", polite announcement, Polish check), hydration console clean.
- [ ] `npm run type-check`, `npm run lint`, and `npm test` pass.
