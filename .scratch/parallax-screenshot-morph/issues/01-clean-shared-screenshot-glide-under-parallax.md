# 01: Clean shared-screenshot glide under parallax

Part of the [parallax-screenshot-morph spec](../spec.md).

**What to build:** Navigating forward from the overview to an **Experience** page morphs that Experience's screenshot panel cleanly from the active slide's card slot to its detail position — no double-exposed ghost or zoom jump from the overview parallax crop. The full detail screenshot glides with the directional page-slide timing and easing while the old **Page region** snapshot fades/slides behind. Both the **Employment** and **Portfolio project** sliders participate using per-kind static shared-element names (`experience-shot-employment` and `experience-shot-portfolio`): only the selected slide of each slider is named, the detail page uses the name for its Experience kind, non-selected slides carry no view-transition name, and the modal keeps suppressing the name. The existing route-surface SSR test is extended for both kinds, the affected view-transitions and experience-slider documentation is reconciled, and the forward morph is verified in a production build/preview. The parallax mechanism, **Page region** transition, modal, back-navigation caveat, and all slider effects remain intact.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The screenshot presentation carries a static view-transition name keyed by Experience kind (`experience-shot-employment` / `experience-shot-portfolio`) when sharing is enabled; the selected overview slide is the only slide that enables sharing, the detail page enables it with its own kind's name, and the modal suppresses it.
- [ ] Server-rendered overview markup names exactly one screenshot per slider (the initially selected first slide) with the two distinct per-kind names; non-selected slides carry no view-transition name; detail markup carries the name matching its Experience kind; the modal carries none; no duplicate view-transition names exist on any rendered page.
- [ ] View-transitions CSS hides the old screenshot snapshot and disables the new snapshot's default fade for both shared names, and styles the morph group with the existing directional slide duration and smooth easing tokens without disturbing the **Page region**, live-root, chrome, or skills-rail rules.
- [ ] The existing route-surface SSR render test is extended for both **Employment** and **Portfolio project** kinds: the detail shared name relates to the selected overview slide of the same kind, non-selected slides are unnamed, and the modal suppression assertion still passes; no new test harness is added.
- [ ] Production build/preview verification passes: forward overview → detail from both sliders glides ghost-free and matches the directional page slide timing; old page transition continues behind; modal open shows no duplicate names; changing slides updates the named slide; lateral/back behaviour follows the documented caveat; no hydration warnings or console errors.
- [ ] View-transitions spec/issue 03 and experience-slider P2 spec/ticket wording are updated to record the per-kind static naming and that shared-element naming changed after parallax; the back-navigation caveat remains documented and accepted.
- [ ] No new dependencies, translated strings, `prefers-reduced-motion` branch, or changes to the parallax mechanism, modal, slider a11y/effects, or machine documents.
- [ ] `npm run type-check`, `npm run lint`, the full test suite, and `npm run build` pass.
