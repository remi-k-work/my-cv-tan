# Typewriter flowing manuscript: one sequential performance over a static, SSR-first manuscript

Status: ready-for-agent
Date: 2026-12-29
Scope: Replace the parallel, word-sliced typewriter with one budgeted sequential **Typewriter** that reveals a sentence-aligned **Manuscript** inside reserved space, render every **Surface**'s **Manuscript** statically and visibly in SSR HTML, and animate only inside the client-only **Experience** modal.

## Problem Statement

An **Experience** description is one continuous **Manuscript**, but the typewriter currently slices it into word-packed 80-character chunks that ignore sentences and viewports. Every chunk mounts its own atom and types simultaneously, so opening the modal shows ~12 independent blinking cursors, ~12 independently reflowing paragraphs, and a brief full-text flash that collapses chunk by chunk. The last chunk is often a one-or-two-word orphan. On mobile, centered text re-centers on every keystroke and the article jumps. Typo churn at 3% per character produces ~25–40 typo corrections per **Manuscript**, adding noise on top of the chaos.

The typewriter also runs on the indexable **Experience** detail route even though that surface passes `animated={false}` — the flag only gates the rise and skill chips today. The site owner's priority is SEO/GEO: every **Surface** must publish the complete **Manuscript** as visible plain text in the initial HTML, with no hidden-text tricks, no cloaking, and no client-side mutation on the canonical detail page that a JavaScript-rendering crawler could snapshot mid-animation.

Finally, the shared `Atom.family` plus the shared module-scope registry's 400 ms idle TTL makes modal reopen behavior timing-dependent (continuation or settled text inside the window, replay after the sweep) and creates an SSR pollution hazard where a second request within the window can render a mid-animation prefix. Effect atoms are meant to be module-scope globals for stable references, so the family should be dropped without introducing per-instance atoms.

## Solution

Every **Surface** renders the complete **Manuscript** statically as plain, visible, sentence-aligned **Paragraph**s in its first HTML response. The **Experience** detail route passes `animated={false}`, which now disables the **Typewriter** entirely: no atom, no stream, no blink, no client-side text mutation. The home-page modal is client-only and never SSR'd, and it is the only place the **Typewriter** plays.

In the modal, the **Manuscript** appears briefly in full, then one coordinated blink empties it into reserved space. A single cursor types the whole **Manuscript** top to bottom, one **Paragraph** at a time, character by character within a ~25-second duration budget, pausing between paragraphs and correcting roughly 5–8 typos per **Manuscript**. Each paragraph occupies its final box from the first frame, so nothing shifts on any viewport. When the stream finishes, the markup settles back into plain paragraphs with no hidden sizer left behind. Closing and reopening the modal replays the same performance deterministically from the start.

The typewriter state is one global atom derived from the selected **Experience**: selecting an **Experience** builds its sequence stream, clearing the selection interrupts and resets it, and the mounted-only animated view keeps SSR and hydration on the plain static **Manuscript** path. No new dependencies, no new test infrastructure, and no markdown rendering are introduced.

## User Stories

1. As a visitor opening an **Experience** from the overview, I want its description **Manuscript** to type once from top to bottom with one cursor, so that the signature effect feels like one coherent performance instead of many simultaneous ones.
2. As a visitor reading an **Experience**, I want the **Manuscript** laid out as sentence-aligned **Paragraph**s, so that a paragraph never ends mid-sentence or begins mid-clause.
3. As a visitor reading an **Experience**, I want a trailing short **Paragraph** merged into its predecessor, so that no one-or-two-word orphan stands alone at the end.
4. As a visitor reading an **Experience**, I want greedy packing of whole sentences up to the 80-character limit, so that paragraph rhythm stays readable on every screen size.
5. As a visitor reading an **Experience** containing one unusually long sentence, I want that sentence kept whole as its own oversized **Paragraph**, so that it is never cut mid-sentence.
6. As a reader of Polish prose, I want abbreviations like "np.", "tzw.", or "tzn." not to start a new **Paragraph**, so that sentence boundaries follow real sentence starts (uppercase or end of text).
7. As a mobile visitor, I want **Paragraph**s left-aligned on narrow screens and centered from `sm` up, so that a growing typed line never re-centers word by word.
8. As a mobile visitor, I want every **Paragraph** to reserve its final size from the first typed frame, so that the modal never scrolls or shifts layout while typing.
9. As a visitor on any viewport, I want the crude 48-pixel mobile minimum-height guess removed, so that the sizer replaces it at every width.
10. As a visitor watching the modal open, I want the full **Manuscript** to show first, then a single coordinated blink into empty reserved space, so that typing starts intentionally rather than through many independent flashes.
11. As a visitor watching the performance, I want one blinking cursor on the currently typed **Paragraph** and no cursor after completion, so that my attention follows a single place.
12. As a visitor, I want finished **Paragraph**s to stay fully visible while later ones type, so that I can re-read earlier text during the performance.
13. As a visitor, I want the typewriter to occasionally mistype and correct itself about 5–8 times per **Manuscript**, so that the effect feels human without becoming twitchy.
14. As a visitor, I want the typo correction to work on code points (including astral characters) without leaving partial characters, so that Unicode text is never corrupted.
15. As a visitor, I want a short breath between **Paragraph**s, so that the flow pauses at paragraph boundaries.
16. As a visitor, I want the whole performance to finish within roughly 25 seconds regardless of **Manuscript** length, so that I never wait a minute for the effect.
17. As a visitor, I want the finished **Manuscript** to settle back into plain paragraph markup with no hidden copy left in the DOM, so that reading, selecting, and copying text afterwards behaves normally.
18. As a visitor closing and reopening the modal, I want the same performance to replay from the start every time, including on a quick reopen, so that behavior is deterministic and not tied to a registry timeout.
19. As a visitor opening a different **Experience**, I want the previous stream interrupted and the new **Manuscript** to type from its beginning, so that selections never bleed into each other.
20. As a visitor arriving directly on an **Experience** detail page or reloading it, I want the complete **Manuscript** rendered statically in plain **Paragraph**s with no animation and no blink, so that I can read immediately.
21. As a visitor navigating between the overview and an **Experience** page, I want the detail page content complete on first paint and static, so that view transitions and the typewriter never fight and the page shows no double animation.
22. As a visitor using the modal, I want the modal rise-in and skill-chip stagger preserved, so that the existing in-page entrance is unchanged.
23. As a search engine crawler reading the initial HTML, I want every **Experience** **Surface** to contain the complete **Manuscript** as visible plain paragraphs, so that the page is fully indexable without executing JavaScript.
24. As a JavaScript-rendering crawler, I want the canonical **Experience** detail page to never mutate its description text client-side, so that no rendered snapshot can capture a partial prefix.
25. As an AI/GEO crawler that does not execute JavaScript, I want the complete description in the initial HTML while **Machine documents** stay unchanged, so that citations see the exact prose.
26. As the SEO-conscious site owner, I want no `opacity-0` sizer, hidden duplicate, off-screen text, or grid stack in any SSR or hydration markup, so that the site never risks hidden-text abuse.
27. As the site owner, I want no user-agent sniffing, bot detection, or bot-only content swapping, so that the site never cloaks.
28. As the site owner, I want no `prefers-reduced-motion` gating anywhere in this feature (ADR-0011), so that the motion policy stays unchanged.
29. As the site owner, I want the **Experience** detail route to render a static **Manuscript** and the **Typewriter** to animate only in the client-only modal, so that the canonical indexable surface is maximally crawler-friendly.
30. As the site owner, I want the client-side blink in the modal accepted as the intentional trade-off, so that no hidden SSR copy is invented to avoid it.
31. As a screen-reader user, I want the complete **Paragraph** text to stay in the accessibility tree once while typing (sizer keeps the full text, typed span is `aria-hidden`), so that I hear the full content without duplicated fragments.
32. As a future maintainer, I want a single global typewriter atom derived from the selected **Experience** with no `Atom.family` and no per-instance `useMemo` atom, so that state follows the repo's global atom idiom.
33. As a future maintainer, I want closing the modal (clearing the selected **Experience**) to interrupt the stream and every open to rebuild it fresh, so that replay is deterministic without depending on the registry idle TTL.
34. As a future maintainer, I want SSR and hydration to never read the typewriter atom, so that server output can never contain a mid-animation prefix and hydration never mismatches.
35. As a future maintainer, I want the sentence chunker to replace the word chunker completely (`chunkTextByWords` removed), so that there is one way to split a **Manuscript** into **Paragraph**s.
36. As a future maintainer, I want one sequential stream emitting `{index, text}` frames with a `NOT_STARTED` sentinel, so that the UI derives per-paragraph visibility from a single ordered source.
37. As a future maintainer, I want the budget, breath, chunk-length bounds, and typo rate in the typewriter domain constants, so that tuning stays in one place.
38. As a future maintainer, I want the static **Manuscript** and animated **Typewriter** to share paragraph presentation rules, so that the settle revert is layout-identical to the initial render.
39. As a future maintainer, I want the paragraph prefix to keep plain `text-wrap: wrap` (never `balance`/`pretty`) while the grid stack overlays it, so that prefix line wrapping stays stable.
40. As a future maintainer, I want the SSR-first / animation-only-in-modal decision and global-atom rationale recorded in ADR-0012, so that the trade-offs are not accidentally undone.
41. As a future maintainer, I want **Manuscript**, **Paragraph**, and **Typewriter** used consistently and defined in `GLOSSARY.md`, so that specs, code, and conversation share one vocabulary.
42. As a future maintainer, I want the view-transitions spec amended so its user story and verification no longer expect a typewriter on the detail page, so that the specs do not contradict.
43. As a future maintainer, I want domain unit tests, sequential-stream tests, and SSR markup assertions to pin the behavior without adding browser or DOM test infrastructure, so that regressions are caught in the existing node-mode suite.
44. As a future maintainer, I want the existing test suite, type-check, lint, and build to stay green, so that the refactor does not regress unrelated surfaces.
45. As an empty or text-less **Experience**, I want the typewriter to render no paragraphs and complete cleanly without a cursor, so that no edge case throws or hangs.

## Implementation Decisions

### SEO/GEO contract (ADR-0012)

- **SSR-first contract, recorded in `docs/adr/0012-ssr-first-typewriter-animation-only-in-modal.md`**: every **Surface** publishes its complete **Manuscript** in the initial HTML as one visible copy per **Paragraph**, in plain paragraph markup. No hidden duplicate, `opacity-0` sizer, off-screen text, or grid stack appears in SSR or hydration HTML.
- **`animated={false}` disables the Typewriter**: the **Experience** detail route already passes `animated={false}`, so it renders the static **Manuscript** — no atom read, no stream, no fiber, no blink, no client-side text mutation. Only the home-page **Experience** modal (client state, never SSR'd) animates.
- **No markdown rendering** in the **Manuscript**.
- **No reduced-motion gating** (ADR-0011), no user-agent sniffing, no bot detection, no skip-to-end for bots, no cloaking.
- The modal's accepted sequence is: full **Manuscript** briefly → one coordinated blink into reserved space → single cursor types top to bottom → settle back to plain paragraphs. The blink is accepted rather than avoided with hidden SSR copy.
- Amend `.scratch/view-transitions/spec.md` user story 11 and verification step 6 to expect a static **Manuscript** on the detail route. **Manuscript**, **Paragraph**, and **Typewriter** are already added to `GLOSSARY.md`.

### Domain — sentence-aligned paragraphs

- Replace word-packed chunking with `chunkTextBySentences(text, maxLength, minChunkLength)`; delete `chunkTextByWords` and translate its tests.
- Split prose into sentences, then greedily pack whole sentences with a single space up to `MAX_CHUNK_LENGTH = 80`.
- A sentence boundary counts only after sentence-ending punctuation (optionally followed by a closing quote/bracket) and whitespace when the next non-space character is uppercase or end of text. Polish abbreviations followed by lowercase continuation do not break.
- Merge any trailing **Paragraph** shorter than `MIN_CHUNK_LENGTH = 28` into its predecessor; repeat until the tail is no longer short or only one paragraph remains.
- A single sentence longer than the limit stays an oversized **Paragraph**, matching the old long-word escape hatch.
- Normalize whitespace runs so no **Paragraph** starts or ends with whitespace; empty/whitespace-only text yields no **Paragraph**s.

### Domain — budgeted sequential stream

- Constants: `MIN_CHUNK_LENGTH = 28`, `TYPING_BUDGET_MILLIS = 25_000`, `INTER_PARAGRAPH_BREATH = 500`, keeping `MAX_CHUNK_LENGTH = 80` and the existing speed/typo-share constants as bounds/seams.
- Keep character-level frames and the existing script planner/typo injection seam. Derive the per-frame hold floor from the duration budget divided by total character count, clamped between a minimum and the existing typing speed, and keep jitter and word pauses scaled to the budget so a ~841–1325 character **Manuscript** finishes in roughly 25 seconds.
- Scale typo probability so a **Manuscript** averages ~5–8 typo corrections instead of ~25–40, preserving swap/skip/insert, pause, delete, retype behavior and code-point-safe deletion.
- Stream frames are `{ index: number; text: string }`, one frame type for the whole performance. `NOT_STARTED = { index: -1, text: "" }` is the pre-first-frame value (`initialValue` of the atom).
- `typewriterSequence(paragraphs, breathMillis, budgetMillis)` iterates **Paragraph**s in order and concatenates each paragraph's per-character stream sequentially (one sequential stream composition, default sequential concurrency), mapping frames to `{index, text}`. Append the inter-paragraph breath as a trailing pause on each paragraph so `Pause` re-emits unchanged text inside the existing run machinery.
- Keep `run`/`typewriterStream`/script planning as the per-paragraph engine, with the budget threaded through.

### State — one global derived atom

- Drop `Atom.family` and do **not** introduce per-instance atoms or `useMemo` atom factories.
- One module-scope atom in the typewriter state module derives from the selected **Experience** atom: with no selection it yields an empty stream, with a selection it yields `typewriterSequence` for that experience's paragraph list, with `initialValue: NOT_STARTED`.
- Reading the selected **Experience** via the atom context means a selection change (open a different experience, close the modal by clearing to `Option.none`) invalidates the node, disposes its lifetime and interrupts the stream fiber, and the next open builds a fresh stream from the start. Reopen replay is therefore deterministic and independent of the registry's 400 ms idle TTL.
- The cross-feature import of the selected-**Experience** atom in typewriter state is accepted (same atom the modal and slider already coordinate through).
- The animated UI is split so a mounted-only child reads the atom; the server render and hydration render use the static **Manuscript** from props and never read the atom.

### UI — static Manuscript and animated Typewriter

- `Manuscript` renders the complete **Paragraph** list as plain visible `<p>` elements, no atom, no cursor, no hidden spans.
- Shared paragraph presentation: `mx-auto max-w-[35ch] text-left text-wrap sm:max-w-prose sm:text-center` — left-aligned on mobile, centered from `sm` up, keeping `max-w-[35ch]` on mobile and `sm:max-w-prose` above it, keeping plain `text-wrap` to override the base `p { text-balance }` and preserve prefix line-wrap stability, and dropping `min-h-12 sm:min-h-auto`.
- Pre-mount (`!isMounted`) the animated component renders the same plain static **Manuscript** as `Manuscript`, so SSR and hydration match with no hidden machinery and no atom read.
- Post-mount while typing, each paragraph becomes a grid stack with both spans in cell 1/1: the full-text sizer span is `opacity-0` (occupies space and stays in the accessibility tree), and the visible typed span is `aria-hidden` with the current prefix plus an inline cursor span using the existing cursor-blink animation (not the old `::after` pseudo-element, which would become a grid item).
- While running, paragraphs before the active index show their full text, the active paragraph shows its current frame text plus cursor, and paragraphs after the active index stay empty inside reserved space. Completed paragraphs show full text before settle as well.
- `AsyncResult.isWaiting` plus the mounted gate drives the running cursor; when the stream is no longer waiting, the active index is the last paragraph, and there is at least one paragraph, the structure settles back to the plain single-copy paragraph markup with no sizer, `opacity-0`, `aria-hidden`, or grid stack remaining.
- Empty/whitespace **Manuscript** renders no paragraphs and no cursor.

### Consumer and surfaces

- `ExperienceDetails` computes the **Paragraph** list once with the sentence chunker, then renders the animated **Typewriter** block when `animated` is true (default, modal) and the static **Manuscript** when false (detail route).
- The modal keeps `animated` default true and keeps its rise/skill-chip stagger; the slider and selector state are untouched.
- No route, loader, head, projection, experience data, translation, or **Machine document** changes.
- Workflow: only the spec and ADR are produced in this pass; implementation tickets are created separately from this spec.

## Testing Decisions

- Good tests assert external behavior, not implementation details; the repo has node-mode `@effect/vitest` tests only, with no jsdom/happy-dom/testing-library and no browser test runner. No new test infrastructure is added.
- **Seam 1 — existing pure domain seam** (`src/features/typewriter/domain/__tests__/`):
  - `helpers.test.ts` replaces `chunkTextByWords` coverage with `chunkTextBySentences`: sentence packing up to the max, greedy multi-sentence packing, orphan tail merge (including recursive merge when the merged tail is still short), single oversized sentence passthrough, abbreviation/lowercase-continuation boundary safety, uppercase/end-of-text boundaries, whitespace normalization, empty/whitespace-only input returns no paragraphs, and reassembly joins back to the whitespace-normalized input with every word preserved.
  - `stream.test.ts` uses the existing `TestClock.adjust` collect helper for `typewriterSequence`: paragraph frames are sequential (all frames for index 0 precede any frame for index 1), indices are monotonic and bounded by paragraph count, each frame carries `{index, text}`, the inter-paragraph breath re-emits the completed paragraph text after its pause, the final frame is the complete last paragraph text, and empty paragraphs yield no frames. Existing frame/deletion/astral/settled tests remain green or adapt to the budgeted per-paragraph engine.
  - `planning.test.ts` keeps the injected-typo and seeded-random seams, adapting expectations for the budgeted holds and scaled typo probability.
  - Add a lightweight assertion that the `NOT_STARTED` sentinel represents nothing typed at index -1.
- **Seam 2 — existing SSR contract seam** (`src/routes/__tests__/-surfaces.test.ts`, `renderToStaticMarkup` + `AtomRegistryProvider` + GT):
  - Detail route (`animated={false}`) and the default `animated` `ExperienceDetails` render the complete **Manuscript** as plain paragraphs: full text present, no `opacity-0`, no grid stack, no cursor glyph/blink class, no `aria-hidden` typed span inside the prose, and exactly one occurrence of a distinctive sentence (no hidden duplicate). Assertions can target the rendered **Experience** details markup or the prose paragraphs so unrelated page-grid classes do not create false positives.
  - Home route markup contains no typewriter prose or typewriter machinery (the modal is client state, never SSR'd).
  - Prior art: the existing `sharedElement` non-duplication check in the same test file.
- **No new automated seam for the modal animation, atom lifecycle, or alignment.** Atom fiber interruption/replay, blink sequence, zero layout shift, mobile alignment, settle revert, typo rate, duration, and typo counting are verified manually against a production build. A registry/runtime lifecycle test is deliberately not added for behavior exercised only in the browser.
- **Manual verification matrix** (production build, `vp build` + preview):
  1. Open an **Experience** from the overview: full **Manuscript** briefly → one coordinated blink → single cursor types top to bottom → paragraphs finish in order → settles to plain paragraphs; cursor gone; no hidden spans or sizer remain in the inspected DOM.
  2. Close and reopen the same **Experience** quickly and after a pause: both replay from the start deterministically.
  3. Switch between **Experiences**: new manuscript types from its start; no leftover text from the previous one.
  4. No layout shift at 35ch mobile width or desktop width while typing; mobile paragraphs left-aligned, centered from `sm` up.
  5. Typo count ~5–8 per manuscript; performance ends around ~25 seconds.
  6. Detail route: static plain paragraphs on first paint; view-source and rendered DOM (Google URL Inspection) both show the full manuscript; no sizer/`opacity-0`/cursor/blink; view transitions still work with no double animation.
  7. Modal rise-in and skill-chip stagger unchanged; no `prefers-reduced-motion` gate added.
  8. Existing suite, type-check, lint, GT checks, and build pass.

## Out of Scope

- Markdown rendering in the **Typewriter** (dropped; all description text is plain prose).
- `prefers-reduced-motion` handling of any kind (ADR-0011).
- User-agent sniffing, bot detection, bot-only skip-to-end, or any cloaking.
- Keeping or restoring the **Typewriter** on the detail route or any server-rendered **Surface**.
- Any permanent hidden duplicate, `opacity-0` sizer, or off-screen text in SSR HTML.
- Per-instance atom factories, `useMemo` atoms, `Atom.family`, `keepAlive`, or deliberate settle-on-reopen.
- Viewport-dependent/ResizeObserver chunking, CSS `steps()`/`clip-path` reveals, per-character span reveals, word-level or hybrid typing.
- New dependencies, browser-mode tests, jsdom/happy-dom/testing-library, or Playwright.
- Changing experience data (`txt`), translations, loaders, heads, projections, discovery/**Machine documents**, screenshots, skills chips, slider, or modal shell.
- Re-adding the glossary entries (already added) or changing view transitions beyond the two-line amendment.
- Creating implementation tickets in this pass.

## Further Notes

- Research basis: `_scratchpad/typewriter-research.md` (round 1: current pipeline, root causes, sentence chunking sketch, reserve-space pattern, speed/duration trade-offs) and `_scratchpad/typewriter-flowing-manuscript.md` (round 2: atom lifecycle probe, SEO/GEO and hidden-text source review, flowing-manuscript v2 design and test plan), both dated 2026-12-28/29.
- ADR: `docs/adr/0012-ssr-first-typewriter-animation-only-in-modal.md` records the SSR-first contract, hidden-text restrictions, `animated={false}` gate, transient client-only inverted sizer, and the global derived atom rationale (including why `Atom.family`, per-instance atoms, and `keepAlive` were rejected).
- Glossary: **Manuscript**, **Paragraph**, and **Typewriter** were added to `Motion & transitions` in `GLOSSARY.md`.
- Spec amendment: `.scratch/view-transitions/spec.md` user story 11 and verification step 6 now expect a static manuscript on the detail page instead of a typewriter playing after settle.
- Key constants chosen in grilling: `MAX_CHUNK_LENGTH = 80`, `MIN_CHUNK_LENGTH = 28`, `TYPING_BUDGET_MILLIS = 25_000`, `INTER_PARAGRAPH_BREATH = 500`, typo target ~5–8 per manuscript.
- Accepted trade-off: the modal briefly shows the full **Manuscript**, blinks once, then types; the detail page never blinks. This is preserved deliberately for SEO/GEO instead of hiding SSR text or using bot detection.
- `experience.json` has 16 experiences with `txt` lengths 841–1325 characters, single-paragraph plain prose; `txt` also feeds SEO projections, which stay untouched.
- Repo test harness facts: vitest runs node-mode `src/**/*.test.ts` via `vp test` with setup `src/testing/gt-setup.ts`; SSR assertions use `renderToStaticMarkup` with the shared atom registry provider; GT dictionaries need regeneration only if translated source files move or copy changes (this refactor is not expected to change copy).
