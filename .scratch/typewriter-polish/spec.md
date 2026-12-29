# Typewriter polish: make the sequential performance feel composed

Status: ready-for-agent
Date: 2026-12-29
Scope: Stage 1 polish of the sequential **Typewriter** in the client-only **Experience** modal: shared **Paragraph** rhythm, a perceptible full-**Manuscript** preview → blink/empty-caret → typing timeline, zero-width cursor craft with next-**Paragraph** breath handoff, and gentle completed-**Paragraph** emphasis. No change to **Paragraph** chunking, the frame contract, typo behavior, SSR-first behavior, or concurrency.

## Problem Statement

The sequential **Typewriter** works, but it does not yet feel like an authored performance. Three things undercut it:

- **The Paragraph structure is invisible.** Tailwind preflight zeroes paragraph margins and the **Manuscript** has no shared vertical-rhythm wrapper, so the 4–6 sentence-aligned **Paragraph**s butt together and read as one run-on block. The benefit of chunking is lost on both the static detail page and the modal.
- **The accepted opening sequence is not perceptible.** The modal briefly renders the full **Manuscript**, then swaps it for empty reserved space and starts typing almost immediately — while the article is still inside its 1-second rise and the dialog is still in its 300 ms starting transition. The one coordinated blink happens under the entrance animation, and the first typed characters arrive roughly 11–25 ms after mount, so by the time the modal is visible, typing is already underway. A visitor never sees “full **Manuscript** → one deliberate blink → caret → typing.”
- **The cursor and attention cues are flat.** The inline caret glyph adds advance width and can wrap onto a new line or push the line at an edge; during the inter-**Paragraph** breath the caret sits at the end of the finished **Paragraph** and then jumps to the next one; and completed **Paragraph**s have no gentle visual distinction from the active one.

Separately, using one continuous sequential stream makes the whole performance run at roughly 11–25 ms per character to stay inside the 25-second budget. That speed makes typo corrections and cursor movement feel hurried, but it is a concurrency trade-off to revisit later — this polish pass keeps the single-cursor, top-to-bottom sequential **Typewriter** and makes it feel intentional within the existing constraints.

## Solution

Polish the sequential **Typewriter** in the modal without changing its architecture or the SSR-first contract:

1. **Give the Manuscript visible paragraph rhythm.** Static **Manuscript** and animated **Typewriter** (including settle) share one spacing wrapper with 12 px vertical gaps on mobile and 16 px from `sm` up. Paragraph presentation stays mobile-left / `sm`-centered with the existing 35ch mobile and prose desktop widths and plain `text-wrap`; no alignment or measure change.
2. **Make the opening choreography intentional.** On modal open, keep the full static **Manuscript** visible for about 800 ms while the article rises. Then switch to the empty reserved space with a single caret on the first **Paragraph** for about 200 ms. Typing starts around 1 second, as the rise ends. Reduce the typing budget from 25 s to 24 s so the whole open-to-settle performance still lands around 25 s. SSR, hydration, and pre-mount still render the plain **Manuscript**, and the **Typewriter** atom is unread until the typing phase.
3. **Refine the caret.** Render the caret as a zero-width overlay so it never adds line-breaking width or wraps onto a new line, keeping the existing 3-second color-cycle blink. During the 500 ms inter-**Paragraph** breath, move the caret to the start of the next empty **Paragraph** so the eye is led forward; the final **Paragraph** keeps its trailing breath as a closing beat before settle.
4. **Add gentle emphasis.** Completed **Paragraph**s keep their full visible text but their typed span is gently dimmed (about 75% opacity with a short transition); the active **Paragraph** stays at full strength. On settle, the markup returns to plain full-opacity **Manuscript** paragraphs.

Everything else about the existing **Typewriter** stays: sentence-aligned **Paragraph**s, single sequential frame stream with the `NOT_STARTED` sentinel, whole-word typo correction and code-point-safe deletion, 500 ms breath, deterministic replay through the single global derived atom with no `Atom.family`, mounted-only animation, no auto-scroll, no reduced-motion gating, and no new dependencies or test infrastructure.

## User Stories

1. As a visitor opening an **Experience** from the overview, I want the complete **Manuscript** to stay visible while the modal rises, so that I register the content before the performance starts.
2. As a visitor watching the modal open, I want one deliberate blink from the full **Manuscript** into empty reserved space with a caret on the first **Paragraph**, so that typing begins intentionally instead of mid-fade.
3. As a visitor watching the modal open, I want the caret to sit alone at the start of the first **Paragraph** for a brief beat before the first character appears, so that the starting point is clear.
4. As a visitor watching the modal open, I want typing to begin around the moment the article's rise ends, so that the entrance and the performance feel coordinated rather than layered on top of each other.
5. As a visitor, I want the whole open-to-settle performance to still finish in roughly 25 seconds, so that adding the preview and caret beat does not make me wait longer.
6. As a visitor reading an **Experience**, I want visible vertical space between **Paragraph**s, so that the prose reads as structured paragraphs instead of one run-on block.
7. As a visitor on mobile, I want **Paragraph**s left-aligned inside the 35ch measure, so that a growing typed line never re-centers word by word.
8. As a visitor on a wider screen, I want **Paragraph**s centered from `sm` up with the prose measure, so that the existing typography stays consistent.
9. As a visitor on any viewport, I want the paragraph rhythm to be identical during preview, typing, and settle, so that spacing never pops or shifts when the phase changes.
10. As a visitor on any viewport, I want the paragraph presentation to reserve its final size from the first typed frame, so that the modal never scrolls or shifts layout while typing.
11. As a visitor following the caret, I want the cursor rendered as a zero-width overlay, so that it never wraps onto a new line or increases the line height at a paragraph edge.
12. As a visitor, I want the caret to keep the existing slow color-cycle blink, so that the brand-consistent cursor feel is preserved.
13. As a visitor, I want only the active **Paragraph** to show a caret while it is typing, so that my attention stays on one place in the sequential performance.
14. As a visitor, I want the caret to move to the start of the next empty **Paragraph** during the breath between **Paragraph**s, so that my eye is led to where typing resumes.
15. As a visitor, I want the final **Paragraph** to keep its caret through a brief closing breath, so that the performance ends with a calm beat before settling.
16. As a visitor reading earlier text while later **Paragraph**s type, I want completed **Paragraph**s to stay fully readable but slightly dimmed, so that the active **Paragraph** stands out without making earlier text hard to read.
17. As a visitor watching the active **Paragraph**, I want it at full strength while it types, so that the current focus is unmistakable.
18. As a visitor after the performance finishes, I want the **Manuscript** to settle back into plain paragraphs at full opacity with no caret, hidden span, grid stack, or sizer remaining, so that selecting, copying, and reading text behaves normally.
19. As a visitor, I want the typo behavior to stay unchanged — occasional mistypes corrected by deleting and retyping the word, with code-point-safe deletion — so that the Typewriter's human feel is preserved while the polish lands.
20. As a visitor opening an empty or whitespace-only **Manuscript**, I want no paragraphs and no cursor, so that the edge case completes cleanly without throwing or hanging.
21. As a visitor closing and reopening the modal, I want the same preview → blink → typing performance to replay from the start every time, so that behavior stays deterministic.
22. As a visitor switching to a different **Experience**, I want the new **Manuscript** to replay its preview and typing from its beginning, so that selections never bleed into each other.
23. As a search-engine crawler reading the initial HTML, I want every **Surface** to contain the complete **Manuscript** once as visible plain paragraphs with the shared rhythm wrapper, so that the page stays fully indexable without JavaScript.
24. As a JavaScript-rendering crawler, I want the canonical **Experience** detail page to remain static and never mutate its description text client-side, so that no rendered snapshot can capture a partial prefix or an animated shell.
25. As a site owner, I want SSR and hydration markup to stay free of preview timing, grid stacks, `opacity-0` sizers, `aria-hidden` typed spans, cursors, and blink classes, so that the SSR-first and hidden-text policies remain intact.
26. As a site owner, I want the **Typewriter** atom to remain unread on the server and during hydration, so that server output can never contain a mid-animation prefix and hydration never mismatches.
27. As a site owner, I want the modal's existing rise-in and skill-chip stagger preserved, so that the entrance motion stays unchanged while the preview plays inside it.
28. As a site owner, I want no `prefers-reduced-motion` gating added to the preview, caret, emphasis, or handoff, so that the site-wide motion policy stays unchanged.
29. As a screen-reader user, I want the complete **Paragraph** text to stay in the accessibility tree once while typing, with the typed copy and caret `aria-hidden`, so that I hear the full content without duplicated fragments or cursor noise.
30. As a visitor using the detail page or navigating between the overview and an **Experience** page, I want the static **Manuscript** to keep its spacing and plain paragraphs with no double animation, so that reading and view transitions stay stable.
31. As a future maintainer, I want the static **Manuscript** and animated **Typewriter** to share one rhythm wrapper and one paragraph presentation rule, so that preview, typing, and settle remain layout-identical.
32. As a future maintainer, I want preview hold, caret lead-in, and typing budget values in the Typewriter domain constants, so that timing stays tunable in one place.
33. As a future maintainer, I want the sequential frame contract and `NOT_STARTED` sentinel to stay unchanged, so that the polish does not create a second state model for the UI.
34. As a future maintainer, I want the preview and lead-in phases to remain client-only UI state that never enters the stream, so that SSR safety and deterministic replay stay simple.
35. As a future maintainer, I want existing domain, SSR, type-check, lint, and build gates to stay green without adding browser or DOM test infrastructure, so that this polish does not expand the test stack.

## Implementation Decisions

### Shared **Paragraph** presentation and rhythm

- Keep the existing **Paragraph** class rules — mobile-left, `sm`-centered, 35ch mobile max width, prose desktop max width, plain `text-wrap` overriding base `text-balance`, no minimum-height guess. Alignment is not changed in this stage.
- Add one shared **Manuscript** wrapper that applies vertical rhythm to its **Paragraph** children: 12 px gaps on mobile and 16 px from `sm` up. Both the static **Manuscript** and the animated **Typewriter** render through this same wrapper, and the settled view returns the exact static wrapper so spacing is identical before preview, while typing, and after settle.
- The spacing wrapper is present in SSR markup for the detail route and the pre-mount/default animated render; it is plain structural markup with no hidden styling or animation machinery.
- Tailwind's preflight resets paragraph margins, so spacing belongs on the shared wrapper rather than on individual paragraph elements; do not split spacing between the static and animated branches.

### Client-only opening choreography

- **Phase model:** `preview` → `blinking` (caret lead-in) → `typing` → settled. The phase machine lives entirely in the client-only **Typewriter** UI.
  - **Preview (about 800 ms):** render the plain static **Manuscript** with the shared rhythm wrapper. This covers the modal's existing rise-in so the full text is seen as the article becomes visible. Do not read the **Typewriter** atom or start the stream during this phase.
  - **Caret lead-in (about 200 ms):** render the empty reserved-space grid state — full-text sizers present but `opacity-0`, empty `aria-hidden` typed spans — with the blinking caret at the start of the first **Paragraph**. No characters are typed yet.
  - **Typing:** mount the atom-reading animated view and let the existing sequential stream play. During the initial waiting state before the first frame, the caret remains visibly anchored at the start of the first **Paragraph**; it must not blink out of existence between the lead-in and the first typed character.
  - **Settled:** return the plain static **Manuscript**, full opacity, no caret, sizer, grid, or `aria-hidden` span.
- **Timing budget:** preview (800 ms) + caret lead-in (200 ms) + typing budget (24,000 ms) keeps open-to-settle at about 25 seconds. Reduce the typing budget to 24 seconds so the added 1 second of choreography does not extend the overall performance.
- **Reset on Experience change:** whenever the selected **Experience** changes while the modal stays mounted, restart the client phase at preview so the new **Manuscript** gets the same opening. Closing the modal already unmounts the view and reopening rebuilds from the beginning; do not reintroduce registry-TTL-dependent behavior.
- **Preserve the existing modal entrance:** do not change the modal shell, dialog transitions, article `animate-rise`, or skill-chip stagger. The preview timing is chosen to fit the existing entrance rather than replacing it.
- **SSR and hydration safety:** the initial React state is the plain **Manuscript** phase, so server rendering and hydration match on plain paragraph markup and never read the atom. The timer and phase flips run only after mount on the client.

### Cursor craft and breath handoff

- Render the caret as a zero-width inline anchor with an absolutely positioned blinking glyph, so it contributes no advance width and cannot wrap onto a new line or push line height at the end of a **Paragraph**. Keep the caret `aria-hidden`.
- Reuse the existing 3-second color-cycle blink animation; do not add a new blink curve, glow, or reduced-motion gate.
- During the inter-**Paragraph** breath, derive a handoff from the existing sequential frames: when the current **Paragraph** has reached its full text (ignoring the trailing typing space) and the stream is still running, render the caret at the start of the next **Paragraph**'s empty typed span instead of leaving it at the end of the completed **Paragraph**. The completed **Paragraph** remains visible in its own box.
- Keep the final **Paragraph**'s trailing breath as a closing beat: its caret stays at the end of the final **Paragraph** until the stream finishes and the view settles. The breath duration stays 500 ms; do not change the stream's trailing-pause contract in this stage.
- The UI derives the handoff from the existing `{index, text}` frame stream; no new frame flag, stream event, or sentinel change is required. The frame contract remains `{index, text}` with `NOT_STARTED` as the pre-first-frame value.

### Active and completed **Paragraph** emphasis

- Completed **Paragraph**s: render the full text in the `aria-hidden` typed span with a gentle opacity reduction of about 75% and a short color/opacity transition. The `opacity-0` full-text sizer is never dimmed or otherwise altered.
- Active **Paragraph**: full opacity at the current typed prefix plus the overlay caret. Future **Paragraph**s remain empty inside their reserved sizer boxes.
- During the breath handoff, the just-completed **Paragraph** is treated as completed and gently dimmed while the caret sits on the next empty **Paragraph**.
- On settle, the plain **Manuscript** renders at full opacity with no lingering transition or dimmed state. Verify readability/contrast of dimmed text on the modal surface during manual verification; do not use a muted text color that drops below readable contrast.

### Unchanged behavior and constraints

- **Paragraph** chunking, sentence boundaries, orphan merging, and the shared chunker seam stay as-is; one continuous paragraph remains rejected.
- Typo planning and correction flow stay unchanged: swap/skip/insert, pause, whole-word delete and retype, code-point-safe deletion, ~5–8 corrections per **Manuscript**. Do not implement suffix-only correction in this stage.
- The single global derived **Typewriter** atom stays the only typewriter state; no `Atom.family`, no per-instance atoms, no `useMemo` atom factory, and no `keepAlive` / settle-on-reopen behavior.
- The modal remains the only animated surface; the **Experience** detail route keeps `animated={false}` and renders the static **Manuscript**.
- Keep the existing inverted-sizer grid stack and `aria-hidden` typed span accessibility contract; the sizer stays `opacity-0` rather than `visibility: hidden` so the full text remains in the accessibility tree.
- Do not add auto-scroll following, alignment changes, word-level typing, markdown rendering, new dependencies, or new browser/DOM test infrastructure.
- No user-agent sniffing, bot detection, bot-only skipping, hidden SSR duplicate, or reduced-motion handling.

## Testing Decisions

- Good tests assert external behavior and markup contracts, not implementation details. The repo's existing node-mode `@effect/vitest` suite is the only automated seam; no jsdom/happy-dom/testing-library or browser runner is added.
- **Seam 1 — existing SSR surface seam:** extend the existing SSR markup assertions to cover the shared **Manuscript** rhythm wrapper on the detail route and the default animated pre-mount render (both contain the wrapper and plain **Paragraph**s, complete copy exactly once, no grid, `opacity-0`, cursor, blink class, `aria-hidden` typed span, or extra hidden copy), while keeping the existing zero-atom-node assertion and home-route no-machinery assertion. Do not assert exact whitespace or implementation-only nesting beyond the shared wrapper contract.
- **Seam 2 — existing domain seams:** keep the sentence chunker, stream/sequence, planning, and typo tests green. The only domain constant change is the typing budget (24 s), so existing duration-bound tests should continue to prove the bounded performance; do not add a new frame shape or sentinel test because the frame contract does not change.
- **Manual verification only** for client-only behavior: preview timing, blink/caret lead-in, phase reset on **Experience** change, zero-width cursor wrapping, breath handoff, completed-**Paragraph** dimming, settle parity, and perceived total duration. These are verified against a production build using the existing manual matrix; no automated seam is added for them.
- **Manual verification matrix (production build):**
  1. Open an **Experience** from the overview: the full **Manuscript** is visible as the article rises; around 800 ms it becomes empty reserved space with a blinking caret at the first **Paragraph**; after about 200 ms typing begins, roughly as the rise ends; the single caret types top to bottom; each breath moves the caret to the next empty **Paragraph**; the final breath is visible; settle returns plain full-opacity paragraphs with no sizer/grid/cursor/`aria-hidden`/`opacity-0` remaining.
  2. Total open-to-settle duration is about 25 seconds, and typo corrections still read as ~5–8 whole-word corrections per **Manuscript**.
  3. At 320 px, 375 px, 768 px, and 1280 px widths: paragraph spacing is visible and identical during preview, typing, and settle; mobile is left-aligned with the 35ch measure; `sm` up is centered with the prose measure; the caret never wraps to a new line or changes line height at the end of a line; no layout shift occurs while typing.
  4. Completed **Paragraph**s are gently dimmed while the active one is full strength; dimmed text remains readable on the modal surface; settle restores full opacity.
  5. Close and reopen the modal quickly and after a pause: both replay the full preview → blink → typing sequence deterministically. If an **Experience** can be switched while the modal remains mounted, its preview restarts for the new **Manuscript**; no text from the previous one remains.
  6. Detail route: view-source and rendered DOM show complete static plain paragraphs with the shared spacing wrapper exactly once, no animation machinery, and no client-side text mutation; view transitions still work with no double animation.
  7. Modal rise and skill-chip stagger are unchanged; no `prefers-reduced-motion` gate was added; empty/whitespace **Manuscript** renders no paragraphs and no cursor; screen-reader inspection shows the full text once in the accessibility tree and no duplicated typed fragments or cursor noise.
  8. Existing test suite, type-check, lint, translation checks, and build pass.

## Out of Scope

- Parallel or concurrent paragraph typing, any `concurrency`/`staggerMillis` option, Duo/Trio/Wave presets, changing the sequential default, snapshot-per-paragraph state, or restoring `Atom.family` / per-instance atoms. That is Stage 2 and gets its own spec, prototype comparison, and ADR/glossary amendment.
- Changing the **Typewriter** glossary definition, ADR-0012, the implemented v1 Typewriter spec, or its issue tickets. Those remain the v1 baseline until Stage 2 decides whether the single-cursor behavior is superseded.
- Suffix-only typo correction, changing typo probability, changing the breath duration, changing the frame shape (`{index, text}`), or removing/altering the `NOT_STARTED` sentinel.
- Auto-scroll follow of the active paragraph, changing paragraph alignment, changing the 35ch/prose measures or `text-wrap`, word-level or hybrid typing, markdown rendering, or collapsing the **Manuscript** to one continuous paragraph.
- Adding a progress bar, typing sounds, per-character effects, a new blink curve, or a cursor glow.
- Animating the **Experience** detail route or any server-rendered **Surface**; adding hidden SSR duplicates, sizers, grid stacks, or `aria-hidden` typed spans; user-agent sniffing, bot detection, or bot-only skipping; `prefers-reduced-motion` handling of any kind (ADR-0011).
- Changing experience data, translations, loaders, heads, projections, discovery/**Machine documents**, screenshots, skill chips, slider, or modal shell.
- New dependencies, browser-mode tests, jsdom/happy-dom/testing-library, or Playwright.
- Creating implementation tickets in this pass.

## Further Notes

- Research basis: the scratchpad note `typewriter-paragraph-chunking-and-parallel-typing.md` (supports Stage 1 polish, rejects collapsing to one paragraph, and sketches the concurrent-stream Stage 2 architecture without `Atom.family`).
- Current-state facts confirmed before this spec: the spec **Paragraph** class is already correct and the surface assertion is green; the real missing piece is the shared vertical-rhythm wrapper because Tailwind preflight resets paragraph margins. The measured sentence chunker produces 4–6 prose-sized **Paragraph**s per **Manuscript** (45–403 chars, ~200 average), so chunking is retained.
- Chosen defaults from grilling: preview hold 800 ms, caret lead-in 200 ms, typing budget 24,000 ms (total ≈25 s), completed **Paragraph** dimming ≈75% opacity, existing 3 s color-cycle blink retained, inter-paragraph breath 500 ms retained, breath caret handoff to the next empty **Paragraph**, no auto-scroll, typo behavior unchanged.
- Deliberately deferred to Stage 2: tunable concurrent paragraph streams inside the existing single global atom, comparison of Sequential / Duo / Trio / Wave presets, and the decision of whether parallel becomes the default — which would require explicit spec, ADR, and glossary amendments because the current **Typewriter** definition says “one cursor.”
