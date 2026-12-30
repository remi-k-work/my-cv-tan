Status: implemented

# View transitions: page continuity for navigation

## Problem Statement

The portfolio has no continuity between its pages. Clicking a nav item or a project slide replaces the current page with the next one in an instant. Each page has its own entrance animation, but they play in isolation, so navigating feels like teleporting rather than moving through a place. For a CV whose purpose is to walk a recruiter from an overview of work into the details of individual projects, that missing spatial continuity makes the experience feel flatter than the content deserves.

## Solution

Adopt the browser View Transition API through TanStack Router's first-class `viewTransition` option as a progressive enhancement. Every page navigation gets a short cross-fade of the **Page region** while the **chrome** stays live and still. Navigations between the overview and an **Experience** page get a directional slide — forward into detail, backward out — so the hierarchy reads. Browsers without the API silently keep today's instant, fully functional site. All existing motion (springs, tilt, modals, ambient effects) is preserved: view transitions animate the gap *between* pages; motion animates interactions *within* them.

## User Stories

1. As a visitor, I want a soft cross-fade when I move between pages, so that I feel continuity between the pages I visit instead of a hard swap.
2. As a recruiter, I want a project's detail page to slide in from the right when I open it from the overview, so that I feel I am going deeper into that project.
3. As a visitor returning from an **Experience** page to the overview, I want the page to slide back in from the left, so that the list-to-detail hierarchy reads in both directions.
4. As a visitor using the browser's back/forward buttons, I want the same directional animation as click navigation, so that history navigation feels part of the same site.
5. As a visitor moving laterally between the overview, education, and contact pages, I want a plain cross-fade without direction, so that top navigation never falsely implies depth.
6. As a visitor, I want the header and skills rail to stay fully alive during a transition — hover effects, float, and sparks included — so that the site's frame never freezes mid-animation.
7. As a visitor clicking nav quickly, I want clicks during a transition to register on the live chrome, so that fast exploration never feels unresponsive.
8. As a visitor, I want transitions to settle in roughly a third of a second, so that the site feels snappy rather than sluggish.
9. As a visitor, I want page transitions to use the same easing family as the site's springs, so that the two motion systems feel like one design language.
10. As a visitor arriving directly on a page, I want content present and complete immediately, so that I can start reading without waiting for an entrance animation.
11. As a visitor opening an **Experience** page, I want the full manuscript to be readable immediately and stay static (no typewriter), so that the detail page is stable and fully indexable without animation.
12. As a visitor opening the experience modal from the overview, I want the modal to keep its existing rise-in entrance, so that in-page interaction feels unchanged.
13. As a visitor on a browser without view-transition support, I want navigation to stay instant and fully functional, so that the enhancement never gates the content.
14. As a visitor landing on a not-found page, I want it to transition like every other page, so that error states feel part of the same site.
15. As the site owner, I want transitions enabled router-wide rather than per link, so that every navigation path — nav links, programmatic navigation, history traversal — is covered by one switch.
16. As the site owner, I want direction derived from language-invariant **Page addresses**, so that transitions behave identically in every site language.
17. As the site owner, I want **Machine documents** (Twins, AI index, sitemap) untouched, so that discovery and citations do not regress.
18. As the site owner, I want the skip link and main-content focus behavior untouched, so that keyboard navigation is unchanged.
19. As the site owner, I want route-level entrance animations removed where view transitions replace them, so that pages do not double-animate (a rise playing under a cross-fade).
20. As a future maintainer, I want the "always animate, no reduced-motion handling" decision recorded as an ADR, so that it is not accidentally "fixed" by a well-meaning contributor.
21. As a future maintainer, I want transition timing exposed as CSS custom properties mirroring the motion tokens, so that page-transition and spring systems can be tuned together.
22. As a future maintainer, I want the shared-element screenshot morph documented, including its duplicate-name trap with the modal, so that it can be maintained without re-research.
23. As an implementing agent, I want a manual verification matrix against a production build, so that visual behavior is checked where it is actually observable.
24. As a visitor clicking rapidly through pages, I want navigation to stay correct even if a known transition-interruption error logs to the console, so that fast use never breaks the site.

## Implementation Decisions

- **Driver: router-wide `defaultViewTransition` on the router factory.** TanStack Router's own option, not React's `<ViewTransition>` component: route commits land on React's synchronous lane via `useSyncExternalStore`, so the component's transition gate never fires on TanStack navigations. Per-link `viewTransition` rejected: the installed router-core (1.172.0) does not remember per-link choices across history traversal, and the replay-on-traversal feature is not present. Router-wide coverage also means the `types` callback runs on popstate, so back/forward animates too.
- **Direction resolution is a pure function of Page addresses.** A new pure module — no router, DOM, or Effect dependency — maps a pair of canonical pathnames to **transition types**. Language-invariant per ADR-0007 (Page addresses carry no language; no Localizer). Returns `["nav-forward"]` overview → **Experience** page, `["nav-back"]` **Experience** page → overview, and `[]` for lateral navigation (overview ↔ education ↔ contact), legacy `/exp*` redirects, same-path navigations, and the first commit (missing pathname) — untyped navigations get the browser's default cross-fade. Shape (trimmed from the research prototype):

  ```ts
  types: ({ fromLocation, toLocation }) => {
    const isHome = (p?: string) => p === "/" || p === undefined;
    if (isHome(fromLocation?.pathname) && toLocation?.pathname && !isHome(toLocation.pathname)) return ["nav-forward"];
    if (!isHome(fromLocation?.pathname) && isHome(toLocation?.pathname)) return ["nav-back"];
    return [];
  }
  ```

- **Named region: the root route's `<main>` becomes the `page` view-transition participant.** The header and skills rail stay unnamed **chrome**: with the Live Root recipe they remain live and unanimated. The main element keeps its id, tab index, skip-link target, and overflow clipping.
- **Live Root recipe**: hide the old root snapshot and disable the new root's animation so unnamed chrome is not frozen behind a stale snapshot during transitions.
- **Overlay pass-through**: make the view-transition overlay pointer-transparent so the live chrome underneath stays clickable during a transition. The page region is the only named participant; named regions skip hit-testing for the transition's duration regardless.
- **Timing language**: durations and easings live in CSS custom properties mirroring the motion-token values; the motion tokens remain the source of truth and a stylesheet comment points at them. Page transition ≈ 900ms with the shared `smooth` easing (a `--vt-*` token, tuned by eye): the default recipe is a depth push (`vt-page-swoop`) — the incoming page starts slightly behind the viewport plane, tilted away, and advances to rest while the outgoing page runs the same curve in reverse, receding as it fades. Directional slides keep the proven recipe structure — fade-out (180ms) then delayed fade-in (260ms) plus a 560ms slide at 140px offset with a slight scale, on an ease-in-out slide curve, all tuned by eye — with the shared `smooth` easing `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Stylesheet placement**: a new global stylesheet beside the existing animation stylesheets, imported from the same entry point.
- **Entrance animations yield to transitions**: route-level `animate-rise` (page grid, page title, experience-detail article, skill chips) is removed — the cross-fade/slide becomes the page's entrance. The shared experience-details component gains an `animated` flag defaulting to true, so the modal (its other consumer) keeps its rise; the detail route passes false. Chrome rises (nav items, language changer) and the scroll-driven rise (certificates) are untouched — they only play on first load or scroll, never on navigation.
- **First paint is plain**: no first-load-only entrance animation. There is no clean signal distinguishing initial hydration from a post-navigation mount, and the hack was rejected. Direct visits render instantly and complete.
- **Always animate** (ADR-0011): no `prefers-reduced-motion` handling anywhere in this feature or site-wide.
- **Known router bug, no wrapper**: rapid navigations can log an unhandled `AbortError` (TanStack #8776; fix pending in #8802). No mitigation ships: this repo has no browser-mode navigation tests, so the suite is unaffected. Revisit when the fix lands or if console noise is observed in production.
- **Motion inventory stays put**: `AnimatePresence` messages, modal entrance, carousel scrolling, pointer tilt, and ambient CSS all stay on motion / Base UI / CSS. The nav active-glow travels as its own named participant (`nav-active-glow`) and the browser morphs it between items; without the API it is a static highlight on the current item, with no Motion fallback. View transitions otherwise only animate the page region during navigations.
- **Shared-element screenshot morph** (issue 03; naming revised after parallax): the screenshot panel carries a static per-**Experience kind** name (`experience-shot-employment` / `experience-shot-portfolio`) on the selected overview slide and the matching detail page, so the browser morphs it between the two positions as its own participant. Only the selected slide of each overview slider is named; non-selected slides carry no name, and a `sharedElement` flag threaded through the shared details/screenshots component suppresses the name in the modal, which otherwise mounts a duplicate `view-transition-name` for the same **Experience** as the slider underneath. Only the image panel is named, never the header text, so no text ghosts. After the slider parallax introduced a permanent crop on the overview frame, the old per-slug `shot-{slug}` names were replaced with these per-kind static names and the stylesheet hides the old screenshot snapshot, disables the new snapshot's default fade, and styles the morph group with `--vt-duration-slide` and `--vt-ease-smooth`, so the forward morph glides ghost-free with the directional page slide.

## Testing Decisions

- Good tests assert external behavior, not implementation: the direction resolver is tested by input pairs → expected **transition types**, not by how the router calls it.
- **One new automated seam**: the pure direction resolver, unit-tested in the existing node-mode vitest setup. Prior art: pure domain tests (`src/domain/__tests__/experience-address.test.ts`, `src/features/experience/domain/__tests__/models.test.ts`). Cases: `/`→`/{slug}` forward, `/{slug}`→`/` back, each lateral pair empty, `/exp` and `/exp/$` sources empty, missing from-pathname empty, same-path empty.
- **No new automated seam for visual behavior.** Cross-fade, slides, Live Root, pointer pass-through, and snapshot behavior are verified manually against a production build (matrix in Further Notes and the issue tickets). Adding browser-mode vitest or Playwright for ~350ms of CSS would be the repo's largest new test seam — disproportionate for a feature that degrades silently.
- The `animated` flag on the shared details component gets no automated seam (the repo has no component-test infrastructure); the manual matrix covers it (modal keeps its rise, detail page does not double-animate).
- The `sharedElement` flag's markup contract is asserted inside the existing surfaces render test for both **Employment** and **Portfolio project** kinds: each detail name is read from a rendered detail surface and related to the selected overview slide of the same kind; non-selected slides are unnamed; the modal render suppresses the name; and no rendered page mounts a duplicate `view-transition-name`. The morph, snapshot hiding, and slide timing themselves stay manual.
- The existing suite must stay green. Nothing in this feature changes server behavior, loaders, or **Machine document** surfaces.

## Out of Scope

- Reduced-motion handling of any kind (ADR-0011).
- React's `<ViewTransition>` component and `addTransitionType` — inert on TanStack navigations.
- Migrating existing motion (nav glow, modal, inline messages, carousel, ambient effects) to view transitions.
- New test infrastructure (browser mode, Playwright).
- Suspense reveal animation for the lazy-loaded contact map (low value; in-page chunk reveal, not a route transition).
- Any change to **Machine documents**, discovery surfaces, or **Page heads**.

## Further Notes

- Research basis: `_scratchpad/react-view-transitions.md` (2026-12-21) — version checks, the lane-gate analysis for why React's component is inert, TanStack source citations, caniuse data (93.33% global support, Nov 2026).
- New glossary terms recorded in `GLOSSARY.md`: **Page region**, **chrome**, **transition types**.
- Verification matrix (production build, `vp build` + preview):
  1. All lateral pairs (`/` ↔ `/education` ↔ `/contact`) cross-fade; chrome stays live and clickable throughout.
  2. Overview ↔ **Experience** page slides directionally; browser back/forward between the pair matches the click direction. The screenshot panel morphs between slide and detail (forward), and opening the modal from the overview mounts no duplicate `view-transition-name`.
  3. Legacy `/exp` links still land on the overview.
  4. Rapid clicks: navigation stays correct; note any #8776 console noise.
  5. First paint on all four pages: instant, no leftover entrance animation.
  6. Modal from the overview keeps its rise-in; detail page shows no double animation and its manuscript is static (no typewriter).
  7. Firefox below the types-support threshold: instant swap, no errors.
  8. Skip link and focus on main content unchanged.
- Snapshot caveats: ambient CSS (float/spark/screenshot cycling) freezes inside rasterized snapshots; imperceptible at 150–300ms, and Live Root keeps chrome live. Keep route loaders cheap with intent preload so final content — not a pending state — is what gets snapshotted.
- Follow-up (2026-12-30): the overview screenshot parallax crop introduced a framing mismatch in the default shared-element crossfade, so the per-slug `shot-{slug}` naming recorded in issue 03 was replaced with per-kind static names on the selected slide and matching detail page, with non-selected slides and the modal unnamed. See the [parallax-screenshot-morph spec](../parallax-screenshot-morph/spec.md); the documented back-navigation caveat remains accepted and unchanged.
- Rounded corners: named participants clip to their box. The page region has no rounding, so no action needed; any future named region must carry its rounding directly.
