# Experience slider: accessible carousel semantics and a peek-and-depth centrepiece

Status: implemented
Date: 2026-12-30

## Problem Statement

The overview page's two **Experience** sliders are visually polished but semantically invisible. Screen-reader users hear an unlabelled pile of articles with no announcement that this is a carousel, how many slides there are, or which one is current. Keyboard users tab through links and buttons hidden off-screen inside slides they cannot see, because the engine only translates slides sideways. The two sliders also sit side by side on the same page with no distinct names, so landmark navigation cannot tell the **Experience** list from the **Portfolio projects** list.

Visually the slider is a full-width single-card carousel with no affordance that more content exists to the side. Swiping and the prev/next buttons work, but the experience is flat compared with the rest of the site's motion language: there is no sense of depth between the current slide and its neighbours, no continuous progress cue while dragging between snaps, and no compact sense of position beyond a row of icon dots.

## Solution

Ship the accessibility and visual upgrades in four sequential passes on the current engine (`embla-carousel-react` 8.6.0 — no version change, no new dependencies, no reduced-motion handling per ADR-0011).

**P0 — accessibility semantics.** Make the slider a conforming non-auto-rotating carousel: an accessible region named by its existing visible panel heading, each slide exposed as a labelled "N of M" group, inactive slides made inert so their hidden links and buttons leave the tab order and accessibility tree, and a visually-hidden polite live region announcing the current slide position. Do this server-first: the semantics are present in the SSR HTML on first paint and are deterministic through hydration.

**P1 — peek-and-depth "wow".** Turn the slider into a partially-peeking card rail on every breakpoint so neighbours are visible; dim and scale the non-selected slides; add a zero-padded `01 / 05` counter next to the prev/next controls; and spring-scale the selected dot on top of its existing shared-element frame. Everything works with embla's default centre alignment and trim-snaps containment, keeps all slides in the DOM, and leaves touch gestures and SSR output untouched.

**P2 — screenshot parallax.** Translate the cycling screenshot layer inside its clipped frame in proportion to how far each slide is from the centre of the rail, so the frame pans across the picture as a user drags, swipes, or steps between slides. The centred active slide sits at identity; peeking neighbours show an offset even at rest. The screenshot fade cycle, tilt/glare, and SSR-first markup stay intact; the slider's static wider inner layer is server-rendered, while parallax transforms are applied only after hydration.

**P3 — rail progress scrubber.** Add a thin, decorative progress track at the top of each multi-slide slider, spanning the full width above the viewport. Its accent fill scales from the left with the rail's continuous scroll progress, spring-smoothed through the shared snappy spring token, so it moves while a visitor drags, swipes, or steps between snaps. The track is hidden from assistive technology, omitted for single-slide panels, and server-rendered as an empty track matching the first slide before hydration.

## User Stories

1. As a screen-reader user, I want each slider exposed as a region with the role description "carousel" and named by its visible panel heading, so that I know I have entered a carousel and which panel it belongs to.
2. As a screen-reader user navigating landmarks on the overview page, I want the **Experience** slider and the **Portfolio projects** slider to have distinct names taken from their visible headings, so that I can tell the two carousels apart.
3. As a screen-reader user, I want each slide exposed as a group with the role description "slide" and an accessible name of "N of M", so that I can understand the set size and my position in it.
4. As a Polish-language visitor, I want the carousel and slide role descriptions and the "N of M" names announced in Polish, so that the semantics are not a mix of languages.
5. As a keyboard user, I want off-screen slides removed from the tab order and the accessibility tree, so that tabbing through the page does not land on invisible links, buttons, or screenshot links.
6. As a keyboard user, I want the first slide to remain fully reachable on first paint, so that I can interact with its more-info button, screenshot link, and excerpt link immediately.
7. As a keyboard user, I want tab order inside the carousel to follow DOM order and no custom arrow-key handling added, so that the slider behaves like ordinary page content.
8. As a keyboard user activating prev, next, or a dot, I want focus to stay where it is, so that I can press the same control repeatedly without losing my place.
9. As a keyboard or assistive-technology user, I want the existing focus-visible outline on the prev/next buttons, dots, more-info button, and links preserved without duplicate per-component focus styling, so that focus remains visible everywhere.
10. As a screen-reader user changing slides, I want a polite, visually-hidden announcement of the current position ("N of M"), so that I hear that the slide changed without the whole dense slide being read aloud.
11. As a screen-reader user loading the page, I do not want the initial slide position announced as a live change, so that arriving on the page is quiet and predictable.
12. As a screen-reader user, I want the live-region announcement localised in English and Polish, so that it matches the page language.
13. As a user, I want the prev/next buttons' disabled state signalled to assistive technology exactly as today, so that the existing accessible labels and disabled semantics are not regressed.
14. As a user, I want the dot buttons' accessible labels and current-state indicator kept exactly as today, so that dot navigation remains understandable.
15. As a visitor using a browser with JavaScript disabled, I want the server-rendered HTML to already carry the carousel region, slide roles, labels, and inert attribute, so that the semantics do not depend on hydration.
16. As a visitor on a slow connection, I want the SSR markup and the hydrated client to agree exactly, so that there is no hydration mismatch or attribute flicker.
17. As the site owner optimised for SEO/GEO, I want every **Experience** to stay in the server HTML on first paint, so that crawlers still read every entry.
18. As the site owner, I want no slider-related layout shift introduced before hydration, so that first paint stays stable.
19. As a future maintainer, I want the navigation-state subscription owned once and shared between the controls and the slide-inert state, so that there is a single source of truth for the selected slide.
20. As a visitor on any screen size, I want the active slide to sit centred with its neighbours partially visible as a peek, so that I can tell there is more content to swipe through.
21. As a mobile visitor, I want the same peek layout on my phone as on desktop, so that the swipe affordance is equally visible on touch devices.
22. As a visitor, I want the first and last slides to sit flush at the viewport edge (trimmed snaps) rather than leaving an empty gutter, so that the rail feels contained and intentional.
23. As a visitor, I want the non-selected slides scaled down and dimmed, so that the active slide reads as the focus of the rail.
24. As a visitor, I want the active slide to stay at full scale and full opacity with no blur applied anywhere, so that its text stays sharp and legible.
25. As a reader of a CV, I want dimmed slide text to remain above comfortable contrast, so that peeking neighbours are never hard to read.
26. As a mobile visitor, I want horizontal swiping, vertical page scrolling, and pinch zoom inside the slider to keep working exactly as today, so that the visual changes never interfere with gestures.
27. As a visitor, I want a zero-padded counter such as `01 / 05` next to the prev/next buttons, so that I can read my position at a glance in the site's editorial style.
28. As a visitor, I want the counter visible on first paint with the correct position and total (no `/ 00` flash), so that the header stays stable during hydration.
29. As a visitor on a Polish-language page, I want the counter digits and separator identical across languages with no new translatable words, so that localisation is not burdened by it.
30. As a visitor, I want the selected dot to scale up with the site's snappy spring on top of its existing travelling accent frame, so that dot navigation feels continuous with the rest of the motion system.
31. As a visitor activating a dot or prev/next, I want the slide transition and the dim/scale class change to feel coordinated, so that the rail settles as one motion rather than two separate jumps.
32. As a visitor with several slides, I want only the current slide exposed to keyboard and screen readers even while neighbours are visible as a peek, so that "visible" never means "tabbable" for an unselected slide.
33. As a visitor with only one slide in a panel, I want the prev/next controls disabled and the counter to read `01 / 01`, so that a single-entry panel still makes sense.
34. As a visitor, I want the existing tilt, glare, screenshot cycling, excerpt links, more-info modal, detail route, and shared-element screenshot morph untouched, so that the slider upgrade does not disturb the rest of the **Experience** surfaces.
35. As a visitor, I want the slider's own scroll animation, dot frame spring, and tilt to stay on the existing embla and motion systems, so that no competing animation engine is introduced.
36. As the site owner, I want all motion to keep animating unconditionally with no `prefers-reduced-motion` branch, so that ADR-0011 stays true.
37. As the site owner, I want to stay on embla 8.6.0 rather than adopt the 9.0.0 release candidate and its accessibility plugin, so that no pre-release engine or plugin with unshipped fixes enters production for this change.
38. As a future maintainer, I want the existing "controls-only re-render" comment updated to describe the new shared-state flow, so that the next reader is not misled about why the component split exists.
39. As a future maintainer, I want the research evidence behind deferring embla v9 recorded by reference, so that revisiting the upgrade after GA starts from the facts.
40. As the site owner, I want keyboard-only and screen-reader manual checks documented as part of verification, so that automated SSR assertions are complemented where they cannot observe behaviour.
41. As a future implementer, I want the P0 pass shippable and verifiable without any of the P1 visual changes, so that the accessibility diff can be reviewed and reverted independently.
42. As a visitor dragging or stepping through the rail, I want the screenshot inside each card to shift at a different rate than the card's own travel, so that the picture feels like it sits behind the card window and the rail gains depth.
43. As a visitor at rest, I want the active slide's screenshot to sit at identity and the peeking neighbours' screenshots visibly offset, so that the depth cue is present without any motion.
44. As a visitor, I want the screenshot fade cycle to keep cycling on its own timetable, so that parallax adds a separate spatial cue rather than replacing the existing timelapse.
45. As a visitor, I want slide titles, excerpts, and links to stay stationary while only the screenshots shift, so that text stays readable and never swims.
46. As a visitor on the detail page or in the more-info modal, I want the screenshot presentation untouched, so that parallax remains a slider-only effect.
47. As a visitor with tilt and glare enabled, I want parallax to compose without fighting the tilted card, so that both effects stay on their own elements.
48. As the site owner, I want parallax to run only after hydration with no change to server markup, so that SSR output and crawlers are unaffected; the shared-element screenshot naming was later revised to per-kind static names by the parallax-screenshot-morph follow-up so the forward morph stays ghost-free under the parallax crop.
49. As a visitor dragging, swiping, or stepping through a multi-slide rail, I want a thin progress track at the top of the slider whose fill follows the rail's continuous scroll position, so that I can feel how far through the set I am between snaps.
50. As a visitor at rest, I want the progress track empty on the first slide and full on the last slide, so that its endpoints match the rail's bounds.
51. As a visitor activating prev/next or a dot, I want the fill to ease into its new position through the site's snappy spring rather than snapping abruptly, so that the scrubber matches the motion language of the dots and selection.
52. As a screen-reader user, I want the progress track hidden from assistive technology, so that it is not announced as a noisy, continuously changing widget while the counter, dots, and live region already report my position.
53. As a visitor with only one slide in a panel, I want the progress track omitted entirely, so that there is no meaningless empty or full bar and no extra empty grid row.
54. As the site owner, I want the progress track server-rendered as an empty bar at the first slide with no layout shift on hydration, and no new dependencies, translated strings, or `prefers-reduced-motion` branch, so that SSR, crawlers, and ADR-0011 stay intact.

## Implementation Decisions

### Scope and sequencing

- Four sequential passes in one effort: **P0** (accessibility, no visual change) shipped and verified first; **P1** (peek + depth + counter + spring dots) shipped second as a separate reviewable change; **P2** (screenshot parallax) added after P1 was seen live, as its own reviewable pass; **P3** (rail progress scrubber) promoted from the research report's remaining shortlist after P2 was live-tuned and reviewed, as its own reviewable pass.
- Engine stays at the installed `embla-carousel-react` 8.6.0. No version bump, no embla plugins (including no v9-only accessibility or SSR plugins), no new dependencies, no new test infrastructure.
- Embla's 9.0.0 RC and `embla-carousel-accessibility` were evaluated and rejected for now: the plugin leaves most of P0 to hand-rolling (no `aria-labelledby` support, region attributes on the viewport rather than the panel wrapper, no `inert`, no live-region element, English-only defaults, no server-side application), the RC distribution has an install-tag trap and post-RC fixes still unreleased. Revisit after a stable 9.0.0 ships.
- `prefers-reduced-motion` stays out of scope per ADR-0011.

### P0 — semantics

- **Modules modified:** the `ExperienceSlider` component (structure, attributes, state wiring), the `SliderPanel` wrapper (passes its existing visible heading id down as a `labelledBy` prop), the `useEmblaSelect` hook (comment only — its returned shape already carries `selectedIndex`, `snapCount`, `canScrollPrev`, `canScrollNext`), and new gt string literals for role descriptions and the "N of M" template.
- **Single navigation-state owner:** `useEmblaSelect` is called once in the slider component itself and its state is passed as a prop to the controls component (which no longer calls the hook). `selectedIndex` therefore drives both controls and per-slide `inert` from one subscription, firing once per snap change (not per scroll frame). Server and first client render both start at index 0, so markup is deterministic; SSR output carries `inert` on every non-first slide.
- **Region:** the slider's grid wrapper (not the embla viewport node) receives `role="region"`, `aria-roledescription` set to a localized "carousel" string, and `aria-labelledby` pointing at the panel caption heading id passed from the wrapper. The name comes from the visible heading — no new heading/label string, and no `aria-label` fallback is needed while the caption always exists. The region wrapper must contain both the viewport and the controls.
- **Slides:** each embla slide wrapper (the element carrying the slide's width and horizontal padding, not the inner article) receives `role="group"`, `aria-roledescription` set to a localized "slide" string, `aria-label` from a localized "N of M" template, and `inert={index !== selectedIndex}` using React 19's boolean `inert` prop. Do not add `aria-hidden` alongside `inert`, and do not put these attributes on the inner article.
- **Announcement:** one visually hidden element per slider with `aria-live="polite"` (Tailwind `sr-only` utility), sibling to the viewport and not itself inert, whose text is the localized "N of M" of the current slide. Do not put `aria-live` on the slides container or the dot list. Do not announce the initial mount. `aria-atomic` is left at default rather than tuning further.
- **Localisation:** the two role-description words and the "N of M" template are authored as gt tagged-template strings alongside the existing slider labels, in both English and Polish dictionaries. No new words are introduced for the P1 counter.
- **Unchanged:** prev/next and dot buttons keep their native button semantics, existing localized labels, `aria-current` on dots, disabled handling, and the global `:focus-visible` outline. No arrow-key handling, no focus movement on control activation, no `aria-setsize`/`aria-posinset`, no `aria-orientation`.
- **Comments:** update the module-scope explanation in the slider that currently says controls re-render on scroll without the viewport re-rendering — the viewport now re-renders on snap changes (not on scroll frames) because it owns `inert`.

### P1 — peek, depth, counter, dots

- **Peek layout:** each slide takes a partial width at every breakpoint — roughly 86% of the viewport on mobile and 80% from the small breakpoint up — keeping the existing slide padding/gap and `overflow-clip` viewport. Embla options stay at defaults (centre alignment, trimmed snaps containment); no `loop`, no `containScroll: false`, no non-zero start index, so no SSR style plugin is needed. No embla option object is passed unless clarity demands an explicit `align: "center"`.
- **Offset-linked dim/scale:** non-selected slides receive a Tailwind class toggle driven by `selectedIndex` — scaled to roughly 0.94 and dimmed to roughly 60% opacity with a short (~400 ms) transition on transform/opacity. Selected slide is identity. No `blur`, no saturation filter, no per-frame tween, no embla scroll-event listener. The transform must live on an element that does not also carry the tilt transform (apply to the slide wrapper, not the tilted article).
- **Numbered counter:** rendered next to the prev/next buttons in the existing prev-next grid area as a non-interactive readout, formatted with zero-padded current index and total separated by slash with `tabular-nums` (e.g. `01 / 05`). Total is derived from the experience list length (not the embla snap count) so the server render paints the true total immediately; current position uses `selectedIndex + 1`. No new translated words.
- **Spring-scaled selected dot:** the existing `Dot` component keeps its icon swap and travelling `layoutId` accent frame, with the selected dot additionally scaling up to roughly 1.25 through the shared `SPRINGS.snappy` token.
- **Unchanged:** touch behaviour (`touch-pan-y`, `touch-pinch-zoom` on the rail), tilt/glare hooks, screenshot cycling, all-slides-in-DOM SSR posture, and the shared-element screenshot naming for view transitions (later revised to per-kind static names by the parallax-screenshot-morph follow-up).

### P2 — screenshot parallax

- **Target:** only the screenshot media inside its existing clipped frame. Slide header, excerpt, and links stay stationary; the whole card never counter-moves (that would fight `useTilt` on the article and make text swim).
- **Geometry:** the screenshot media layer is larger than its clipped frame so the frame can pan across it, and counter-translates against the slide's travel, so the frame pans across the image in the opposite direction to the card's motion. The centred active slide is at identity; peeking neighbours show an offset even at rest. Travel is measured in slide-width steps (normalized progress per slide width, independent of the number of experiences) so one slide step reaches the configured maximum offset, clamps beyond, and a single-slide rail stays at identity. The layer's painted overhang and the rail's clipped viewport together determine whether an uncovered strip can be seen; with the current peek layout the strip falls outside the clip, so the maximum offset can be tuned by eye beyond the painted overhang. Tuning numbers are live constants rather than fixed spec values; see the ticket's tuning history for the values tried and the crop-versus-travel trade-offs.
- **Mechanism:** follow embla's reference parallax tween — subscribe in an effect to `scroll`, `reInit`, and `select` on the v8 API (no v9-only `slideFocus`), gate per-frame writes so only slides in view are updated, and write the layer's transform directly with no React re-render. No motion-value bridge and no new dependencies; motion stays on tilt, glare, and the selected-dot spring. No `prefers-reduced-motion` branch (ADR-0011).
- **Scope:** overview slider only. The shared **ScreenShots** presentation on the detail route and in the more-info modal is unchanged unless the effect is explicitly requested there.
- **Unchanged:** the time-driven screenshot fade cycle, all slides in the DOM, `overflow-clip` frames, the shared-element view-transition name on the clipped outer frame (never on the moving layer; naming later revised from per-slug to per-kind static names by the parallax-screenshot-morph follow-up), touch gestures, and the SSR-first posture (the static wider layer is in server markup; no parallax transform is server-rendered). No new translated strings.

### P3 — rail progress scrubber

- **Placement:** a full-width thin track at the very top of the slider grid, spanning both columns above the viewport (a `scrubber_scrubber` grid area), so it leaves the viewport-to-controls spacing untouched and reads as a rail-wide progress line above the cards. The row is rendered only when the panel has more than one **Experience**; the grid template is chosen from the experience list length, so single-item panels have no extra row or gap and SSR layout matches.
- **Measure:** the fill follows embla's raw `scrollProgress()` clamped to 0..1 — empty on the first snap, full on the last, continuous with drag and snap tweens. This is a truthful scroll position rather than a slide-index interpolation; with trimmed snaps the edge intervals are slightly shorter and the bar reflects that.
- **Driving:** a separate `useEmblaProgress` hook mirrors the parallax hook's effect-owned subscription to `scroll`, `reInit`, and `select`, pushing progress into a motion value (no React state and no re-render per scroll frame). The motion value is passed through `useSpring` with the shared `SPRINGS.snappy` token, and a presentational `ProgressScrubber` renders the fill with `scaleX` from a left origin. Progress is never folded into the navigation-state hook because that state drives slide `inert` and must re-render only on snap changes.
- **Look and semantics:** the track is full-width, rounded-full, thin, and muted (`bg-surface-1` against the panel's `bg-surface-2`) with an accent fill (`bg-accent`). It is purely decorative: `aria-hidden="true"` and no `progressbar` role, because the counter, dots, and polite live region already report position and a continuously changing progressbar would be noisy for assistive technology.
- **SSR:** the track is server-rendered as an empty fill at `scaleX(0)`, matching progress 0 on the first slide; the fill only moves after hydration. No new dependencies, no translated strings, and no `prefers-reduced-motion` branch (ADR-0011).
- **Unchanged:** touch gestures, parallax, dim/scale, peek widths, counter, spring dots, live region, inert semantics, all-slides-in-DOM SSR posture, and the detail route/more-info modal.

## Testing Decisions

- **What makes a good test here:** assert the external contract of the rendered surface — the attributes, labels, localized copy, and inert/peek/counter output a visitor or crawler receives in server HTML — not internal hook wiring, component state, or embla internals.
- **One seam, existing:** the route-surface SSR render test (`renderRoute` / `renderWithGT` using `renderToStaticMarkup` with the committed en/pl dictionaries) already renders the overview route through the real slider components and asserts markup. Extend that test suite rather than adding a new test file, unless the additions make it unwieldy; even then, keep the same SSR-render seam.
- **Cases to add at that seam (on the overview route with non-empty employment and portfolio fixtures, both locales):**
  - two carousel regions exist, each with `role="region"`, localized `aria-roledescription`, and `aria-labelledby` whose id matches the distinct panel caption heading ids (not a duplicated/generic label);
  - slides carry `role="group"`, localized `aria-roledescription="slide"`, and localized `aria-label` "N of M";
  - the first slide is not inert and every subsequent slide renders `inert` in SSR markup;
  - the visually-hidden live region exists with `aria-live="polite"` (and is not inside an inert element);
  - all **Experience** entries remain present in the SSR markup;
  - the counter renders zero-padded `01 / 0N` on first paint;
  - peek width classes are present on slide wrappers and non-selected dim/scale classes are present on non-selected slides.
  - existing `Dot` snapshot-ish render assertions still pass with the spring-scale change.
- **P2 seam:** parallax is applied only after hydration as inline transforms; the server markup carries only the static wider inner layer and no parallax transform, so no SSR assertion is added for it; the existing SSR regression assertions (semantics, peek width, counter, no blur, shared-element naming — later extended for the per-kind static names by the parallax-screenshot-morph follow-up) must stay green. If a pure tween-math helper falls out of the implementation, it may be tested at the existing test seam; otherwise verification is manual only and no new harness is introduced.
- **P3 seam:** extend the same route-surface SSR test: multi-item overview markup carries two decorative scrubber tracks (`aria-hidden="true"`, no role) inside the carousel regions, each with a `scaleX(0)` fill and the top scrubber grid row; single-item overview markup omits both the scrubber and its grid row entirely. No pure math helper or new test harness is needed; live drag/step behaviour, spring smoothing, placement, and hydration cleanliness are verified manually.
- **No new automated seams:** no jsdom/testing-library/component tests, no browser-mode tests, because the repo has no component-test infrastructure and adding it for this feature is disproportionate. Hydration equality follows from the deterministic SSR props; behaviour (keyboard tab order, live-region announcements, swipe physics, transition feel) is verified manually.
- **Manual verification matrix:**
  1. Production build: overview page suggests both carousels at first paint (role/labels/inert/counter in view-source or curl HTML).
  2. Keyboard-only pass: tab skips off-screen slide links/buttons; activating prev, next, and dots does not move focus; disabled prev is skipped on slide 1; focus-visible ring shows on every control.
  3. Screen-reader spot check (e.g. NVDA + Chrome or VoiceOver + Safari): region name + "carousel", per-slide group + "N of M" + "slide", polite position announcement on slide change, Polish dictionary check.
  4. Touch pass on a real phone: horizontal swipe, vertical page scroll starting on a slide, pinch zoom; peek layout visible; neighbours dimmed/scaled during drag and settle.
  5. Regression pass: tilt/glare still work, screenshots still cycle, more-info modal and detail route still work, shared-element screenshot morph stays clean (naming later revised to per-kind static names by the parallax-screenshot-morph follow-up), no hydration warnings in console.
  6. Parallax pass: dragging, swiping, prev/next, and dot jumps move the screenshot layer inside each clipped frame in the opposite direction to the slide travel; the centred slide sits at identity; peeking neighbours show an offset at rest; header/excerpt/links stay stationary; the fade cycle still runs; detail page and modal screenshots are unaffected; no hydration warnings or console errors.
  7. The existing test suite, `type-check`, `lint`, and `gt:validate` stay green (new gt literals require regenerating committed dictionaries per the repo's gt workflow).
  8. Scrubber pass: the top track spans the slider width above the viewport in every multi-slide panel; the fill moves continuously during drag/swipe, settles through the snappy spring on prev/next and dot jumps, is empty on the first slide and full on the last; single-item panels show no track or blank row; SSR first paint shows the empty track; no hydration warnings or console errors.

## Out of Scope

- Migrating to embla 9.0.0 RC or adopting `embla-carousel-accessibility` / `embla-carousel-ssr` (parked until GA).
- `prefers-reduced-motion` handling of any kind (ADR-0011).
- Staggered slide-content entrance choreography, coverflow/3D deck, velocity/skew effects, and free-scroll/drag-free marquees — all deliberately parked; P2 (screenshot parallax) was promoted after P1 was seen live, and P3 (rail progress scrubber) was promoted as the one remaining recommended item from the research report's shortlist.
- Any new lightbox or expansion animation (the more-info modal and native view transitions already cover expansion).
- Autoplay, loop mode, breakpoint option sets, and explicit embla option objects.
- Adding a DOM/component/browser test harness or new dependencies.
- Changes to **Machine documents**, discovery surfaces, **Page heads**, or structured data.
- Changes to RTL/other locales beyond en/pl.

## Further Notes

- Research basis: `_scratchpad/embla-vs-motion-carousel-research.md` and `_scratchpad/carousel-p0-p1-wow-research.md` (both 2026-12-30). The second file records the WAI-ARIA APG carousel pattern alignment, the per-effect scorecard, and the v9 RC source-level fact check. Deferring embla v9: latest stable remains 8.6.0; the RC's accessibility plugin is partial, client-only, English-defaulted, and its post-RC fixes (rootNode targeting, slide visibility) are unreleased.
- Chosen vocabulary: the UI feature remains the **Experience slider** (component names unchanged) inside a **SliderPanel**; "carousel" and "slide" are used only as the localized ARIA role descriptions exposed to assistive technology. No new domain terms are added to the glossary.
- P1 numbers chosen for this site's restraint (a CV must stay skimmable): slide width ≈86% / 80%, inactive scale ≈0.94, inactive opacity ≈0.60, transition ≈400 ms, selected-dot scale ≈1.25 — tune by eye in one pass without changing approach.
- P1's peek is what makes the dim/scale effect visible; without partial widths the side slides are fully off-screen. Keep them in the same pass.
- The counter's total comes from the experience list length (deterministic for SSR) while the dot row and controls still use the embla-derived snap count; for the current one-slide-per-snap, trimmed-snaps layout both agree. Single-item panels therefore read `01 / 01` with disabled controls.
- P2 tuning (layer overscan and maximum counter-translation per slide step) is intentionally live-tuned by eye through the hook's exported constants; the dated values tried and the crop-versus-travel trade-offs are recorded in ticket 04's comments rather than duplicated here. Active slide identity at centre, no blur or 3D; the user chose stronger pure pan over an offset-linked zoom-settle mechanism, accepting the larger static crop. P2 was promoted after the user accepted the P1 pass and confirmed the physical-phone gesture pass; embla v9 remains deferred (`latest` 8.6.0, `next` 9.0.0-rc04 as of 2026-12-30).
- P3 follows the research report's scroll→motion-value pipe and uses the shared `SPRINGS.snappy` token with no hand-tuned constants; the user chose the top-of-grid placement so the track sits in the previously unused space above the viewport. The report's remaining ideas (staggered entrance, coverflow, velocity/skew, lightbox, drag-free) stay parked, and embla v9 remains deferred until a stable release.
- Adding new gt tagged-template literals changes the committed dictionaries: run the repo's gt generate step and commit the dictionary updates; the translation-coverage test should confirm no untranslated literals remain.
- Follow-up (2026-12-30): the parallax crop broke the forward shared-element screenshot morph framing; the [parallax-screenshot-morph spec](../parallax-screenshot-morph/spec.md) revised the naming left untouched by P2 from per-slug to per-kind static names (`experience-shot-employment` / `experience-shot-portfolio`) on the selected overview slide and matching detail page, hid the old cropped snapshot, disabled the new snapshot's fade, and aligned the morph group with the directional slide duration and smooth easing. The parallax mechanism and geometry remain as P2 shipped.
