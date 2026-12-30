# Typewriter typography: eliminate orphan words from Manuscript Paragraphs

Status: ready-for-agent
Date: 2026-12-30
Scope: Improve static **Manuscript** Paragraph typography so multi-word **Paragraph**s no longer end in a single orphan word, across every viewport. Add `text-pretty` and a deterministic last-two-words non-breaking glue to static **Manuscript** renders only (SSR, static **Experience** detail page, modal preview and settle), keeping the animated **Typewriter** phases on plain `text-wrap` to preserve sizer prefix stability. No change to **Paragraph** chunking, timing knobs, measures, alignment, or the animated phase.

## Problem Statement

Visitors reading an **Experience** **Manuscript** see many orphan words - a single short word stranded alone on the last line of a **Paragraph**, especially on mobile screens where the measure is a narrow 35-character column with left alignment (short Polish words such as "w IT.", "SEO.", "IT." land alone and the ragged edge makes them visually loud). Every **Surface** currently lays out **Paragraph**s with greedy `text-wrap: wrap` and has no orphan mitigation in any phase: the settled modal view, the modal preview, the static **Experience** detail page, and the server-rendered HTML all inherit the same greedy line breaking. The base paragraph rule in the global stylesheet offers `text-balance`, but **Paragraph** presentation deliberately overrides it to `text-wrap` for prefix stability during typing, so even the static reading surfaces get no avoidance.

The result reads as unfinished typography on the site's most prominent prose, and it is worst exactly where the measure is tightest (mobile). At the same time the site has hard constraints that rule out naive fixes: server-rendered HTML must contain the complete **Manuscript** once as plain visible **Paragraph**s (ADR-0012), the animated modal's grid-sizer stack requires greedy-wrap prefix stability (`text-wrap` cannot be replaced with a whole-block optimizer during typing), and the site's copy, copy-paste text, and screen-reader output must stay untouched.

## Solution

Improve **Manuscript** **Paragraph** line breaking on static surfaces with two complementary changes that work on any screen size:

1. **Browser-native orphan avoidance where available:** the static **Manuscript** **Paragraph** class uses `text-pretty` instead of `text-wrap`. In Chromium (117+) this discourages excessively short last lines and improves the overall rag; in browsers without `pretty` support it silently falls back to plain wrap, so it is a zero-risk progressive enhancement uniform across viewports.
2. **A deterministic floor on every screen:** the last two whitespace-separated words of every multi-word **Paragraph** are rendered bound together in a non-breaking inline span (`white-space: nowrap`), so the last line always carries at least two words together on any viewport, browser, or language. The underlying text is unchanged - no inserted invisible characters, no data mutation, byte-identical selection, copy-paste, search, and screen-reader output.

Both changes apply only to static **Manuscript** renders (server HTML, static **Experience** detail page, modal preview, modal settle). The animated **Typewriter** phases keep their existing `text-wrap` presentation and untouched typed-text rendering so the grid sizer's prefix stability stays intact. **Paragraph** geometry, alignment, measure, vertical rhythm, chunking, and every timing knob remain unchanged.

## User Stories

1. As a visitor reading an **Experience** on mobile, I want **Paragraph**s to never end with a single orphan word, so that the narrow left-aligned column reads as polished prose.
2. As a visitor reading an **Experience** on desktop, I want the last line of each **Paragraph** to carry at least two words, so that the wider measure also avoids stranded tail words.
3. As a visitor on any viewport between mobile and desktop, I want the same orphan protection to apply, so that resizing the window never reintroduces a single-word tail.
4. As a visitor in Chromium, I want `text-wrap: pretty` to rebalance short last lines beyond the hard two-word floor, so that the overall rag looks intentional even when a two-word tail would still be short.
5. As a visitor in Firefox or Safari (where `pretty` is not guaranteed), I want the two-word glue to keep working on its own, so that the core orphan guarantee is browser-independent.
6. As a visitor, I want the static **Experience** detail page to show the improved typography, so that the indexable reading surface benefits from the fix.
7. As a visitor opening an **Experience** modal, I want the preview and settled **Manuscript** to show the improved typography, so that the typed performance resolves into well-set prose.
8. As a visitor watching the modal, I want the typed performance to keep its existing stable layout while typing, so that the sizer never lets the growing text push paragraphs around mid-performance.
9. As a visitor watching the modal settle, I want any single re-wrap at settle to be subtle enough not to distract, so that the return to plain **Paragraph** markup still feels composed.
10. As a visitor, I want **Paragraph** measure, alignment (mobile-left, `sm`-centered), vertical rhythm, and the shared rhythm wrapper unchanged, so that the site's established typography stays consistent.
11. As a visitor on mobile, I want the 35-character measure preserved, so that the readability and deliberate left alignment are not traded away for orphan chasing.
12. As a visitor, I want the last-two-words binding to never overflow the measure on any tested viewport, so that the glue cannot cause horizontal scrolling or clipped text.
13. As a visitor reading Polish or English copy with diacritics and punctuation, I want the glue to split on whitespace only and preserve every character exactly, so that punctuation, quotes, and diacritics stay attached to their words.
14. As a visitor, I want a single-word **Paragraph** to render unchanged with no wrapper, so that short edge-case copy does not get a degenerate or empty span.
15. As a visitor selecting and copying **Manuscript** text, I want the copied text byte-identical to the authored copy, so that no invisible characters, non-breaking spaces, or word joiners pollute my clipboard.
16. As a visitor using find-in-page, I want to find words in the last two positions of a **Paragraph**, so that the visible text markup does not break searchability.
17. As a screen-reader user, I want the complete **Paragraph** read once as normal prose, so that the glue span adds no semantic noise, duplication, or pronunciation difference.
18. As a search-engine crawler or AI fetcher reading the initial HTML, I want the complete **Manuscript** in plain visible **Paragraph**s exactly once, so that the SSR-first SEO/GEO contract stays intact.
19. As a JavaScript-rendering crawler, I want the canonical **Experience** detail page to remain static with no client-side text mutation, so that rendered snapshots stay complete and stable.
20. As a hydration checker, I want server and client initial markup to stay identical, so that the glue adds no hydration mismatch.
21. As a visitor on an unsupported browser, I want the static typography to degrade to today's wrap layout plus the glue floor rather than break, so that the enhancement never regresses correctness.
22. As a visitor opening an empty or whitespace-only **Manuscript**, I want no paragraphs and no glue spans, so that the edge case completes cleanly.
23. As a visitor reading any of the 16 authored **Experience**s, I want zero single-word last lines across all **Paragraph**s at 320, 375, 414, 640, 768, and 1280 px widths, so that the fix is verified against the real content corpus rather than fixtures only.
24. As a maintainer, I want the static and animated **Paragraph** presentation derived from one shared geometry/measure/alignment base with named static and animated classes, so that the two paths differ only in their wrap behavior and neither can drift on geometry.
25. As a maintainer, I want the obsolete "static Manuscript and animated Typewriter stay layout-identical" claim removed or corrected in the constants documentation, so that the code comments match the intentional wrap difference.
26. As a maintainer, I want the animated phase to keep plain `text-wrap` and unmodified typed text, so that the sizer prefix-stability invariant accepted in ADR-0012 stays true.
27. As a maintainer, I want all timing and chunking knobs (typing budget, stagger, preview hold, caret lead-in, speeds, paragraph finish hold, min/max chunk length, typo constants) untouched, so that this typography change does not cargo-cult unrelated levers.
28. As a maintainer, I want the glue logic to be a small pure splitter with focused unit tests, so that edge cases are proven independently of full route rendering.
29. As a maintainer, I want the existing SSR surface test to pin the new static class contract and the glue markup contract, so that future changes cannot silently drop `text-pretty` or the nowrap span.
30. As a maintainer, I want the animated-phase class contract preserved in the existing surface assertions, so that the typing path stays on `text-wrap`.
31. As a maintainer, I want the plain-text extraction helpers in the surface tests to handle the glue span's nested markup, so that copy-completeness assertions still compare exact authored text.
32. As a maintainer, I want no new runtime dependencies and no browser/DOM test infrastructure added, so that the repo's existing node-mode test stack remains the only automated seam.
33. As a maintainer, I want the existing test suite, type-check, lint, translation checks, and build to stay green, so that the change ships through the established gates.
34. As a maintainer, I want hyphenation, justification, `text-wrap: balance`, and `orphans`/`widows` properties left off the static path, so that the authored look is preserved and only effective, applicable techniques are used.
35. As a maintainer, I want the before/after orphan measurements and settle-re-wrap eyeball outcome recorded in the research note, so that the verification evidence lives with the findings.

## Implementation Decisions

### Static vs animated Paragraph presentation

- Extract the shared **Paragraph** geometry, measure, alignment, and centering rules into a common base (mobile-left, `sm`-centered, 35ch mobile max width, `max-w-prose` from `sm` up) and derive two named presentation classes from it:
  - the **static** **Manuscript** **Paragraph** class: the shared base plus `text-pretty` (no `text-wrap` utility);
  - the **animated** **Typewriter** **Paragraph** class: the shared base plus `text-wrap` (unchanged behavior).
- **Manuscript** renders **Paragraph**s with the static class. `CaretLeadIn` and `AnimatedParagraph` keep the animated class and remain otherwise untouched.
- `text-pretty` is the Tailwind utility mapping to `text-wrap: pretty`; it is a progressive enhancement - unsupported engines fall back to wrap, so no feature detection is introduced.
- Retire the comment claiming the static **Manuscript** and animated **Typewriter** are layout-identical; replace it with a note that they share geometry/measure/alignment and differ deliberately in wrap style (static optimizes the settled rag; animated keeps greedy wrap for sizer prefix stability).
- Do not touch the global base paragraph rule, the shared **Manuscript** rhythm wrapper, or the measure numbers.
- Do not use `text-wrap: balance`, `orphans`/`widows`, `hyphens: auto`, `text-align: justify`, or the unimplemented `avoid-short-last-line`. Hyphenation stays off initially; it is only revisited if the verification matrix shows visibly bad last lines that `pretty` + glue do not fix.

### Last-two-words non-breaking glue

- Add a small pure splitter that takes a **Paragraph** string and returns the head text and the tail text consisting of its last two whitespace-separated words (or signals that there is no two-word tail for empty, whitespace-only, or single-word input). Splitting is on whitespace only; all original characters, punctuation, diacritics, and quote marks stay attached to their words.
- **Manuscript** renders each **Paragraph** as: the head text, a single separating space when the head is non-empty, then the tail wrapped in an inline `<span>` carrying the Tailwind `whitespace-nowrap` utility (`white-space: nowrap`). Empty, whitespace-only, and single-word inputs render as the original string with no span.
- The glue is applied unconditionally to every multi-word **Paragraph** in **Manuscript** (including SSR, static detail, modal preview, and modal settle); no width measurement or client-side logic is involved, so SSR and hydration stay identical.
- The glue is markup-only: no strings are mutated, no non-breaking space (`U+00A0`), word joiner (`U+2060`), zero-width character, or `<wbr>` is inserted, and the authored content and data stay untouched. Copy-paste text, find-in-page, and screen-reader output are therefore unchanged.
- The animated phase does not glue: the typed prefix renders as plain text and the full-text sizer renders the original string. At settle the view converges to the static **Manuscript**, which applies the glue and `text-pretty`.

### Unchanged behavior and constraints

- **Paragraph** chunking (`MAX_CHUNK_LENGTH`, `MIN_CHUNK_LENGTH`, sentence-aligned packing, short-tail merge) is untouched.
- All timing and performance knobs are untouched: typing budget, stagger, preview hold, caret lead-in, paragraph finish hold, typing/deleting speeds, minimum frame hold, typo probability/targets/shares, and the zero-width caret/breath handoff behavior.
- **Manuscript** rhythm wrapper, measures, alignment, and no-minimum-height rule stay as they are.
- SSR/hydration contract stays: every **Surface** publishes the complete **Manuscript** once as plain visible **Paragraph**s; no sizer, `opacity-0`, `aria-hidden` typed span, grid stack, caret, or client mutation enters server HTML. The **Typewriter** remains modal-only and atom-free on server-rendered surfaces.
- No client-side branching, user-agent sniffing, bot detection, hidden duplicates, or reduced-motion gating.

### Accepted consequences and fallback

- Because the modal preview and settle use the static class while the blinking/typing phase uses the animated class, the swap points can differ in line layout: box height may shift at the preview-to-blinking swap (text hidden, paragraphs below may move) and the final text re-wraps once at settle. The settle re-wrap is accepted if it reads as subtle by eye during the verification matrix.
- If the settle re-wrap looks objectionable, do not ship a visible jump: either extend verification to the animated phase and align the treatments only after proving the sizer still contains the typed prefix on every frame, or reconsider the approach. Editing the static class alone is not a fallback.
- The glued two-word tail could in principle exceed the mobile measure for two very long words, but the real **Manuscript** corpus (73 **Paragraph**s, 45-403 characters) has no such pair; the verification script checks that the glued span's width never exceeds the paragraph measure at every tested width.

## Testing Decisions

- Good tests assert external, observable behavior and markup contracts, not implementation details. The repo's existing node-mode `@effect/vitest` suite is the only automated seam; no jsdom/happy-dom/testing-library, Playwright, or browser runner is added.

### Seam A - existing SSR surface seam

- Extend the existing **Manuscript** surface tests in `-surfaces.test.ts` (rendered through `renderWithGT` and **Experience** surfaces, with the existing `proseParagraphs`/`proseParagraphElements`/`assertPlainManuscript` helpers).
- Pin the static **Paragraph** class contract: `text-pretty` present; `text-wrap` absent; `text-balance` absent; geometry/measure/alignment classes (`mx-auto`, `max-w-[35ch]`, `text-left`, `sm:max-w-prose`, `sm:text-center`) still present; no minimum-height guesses.
- Pin the glue markup contract on static **Manuscript** renders (detail route, default animated pre-mount render, and any other static surface): the final two words sit inside a `<span class="... whitespace-nowrap ...">` element, the preceding text sits outside it, and the concatenated plain text equals the authored **Paragraph** exactly once.
- Cover fixture paragraphs with: a multi-word **Paragraph**, a two-word **Paragraph**, a single-word **Paragraph** (no span), punctuation/quoted tail words, and Polish diacritics. Keep the existing empty/whitespace-only **Manuscript** test rendering no paragraphs and no glue spans.
- Keep all existing plain-**Manuscript** invariants (complete copy once, shared rhythm wrapper, no `opacity-0`, grid, cursor/blink markup, `aria-hidden`, `?`, or `min-h`), and keep the existing no-machinery assertions on the home route.
- Update the test helper that extracts plain **Paragraph** text so it concatenates text across the glue span instead of assuming no child tags, preserving exact copy-comparison assertions (and do not weaken the "complete copy exactly once" guarantee).
- Animated-phase class assertions, if the existing suite reaches them, stay on `text-wrap`.

### Seam B - existing pure domain seam

- Add focused unit tests for the tail splitter alongside the existing pure helper tests (domain helpers prior art): empty string, whitespace-only, single word, exactly two words, many words, multiple/irregular whitespace normalized as the render expects, punctuation and closing quotes on the tail words, and Polish diacritics. Assert head/tail split boundaries exactly.
- The splitter tests prove the edge-case behavior cheaply; the SSR seam proves it is wired into **Manuscript** markup and copy guarantees.

### Not an automated seam

- Animated-phase behavior (`CaretLeadIn` / `AnimatedParagraph` keeping `text-wrap`, unglued typed text, preview-to-blinking height behavior, settle re-wrap) depends on client-only timers and the atom and has no DOM test seam; it is covered by code review and the manual verification matrix, matching prior typewriter specs.

### Manual verification matrix

1. Run the dev server or production preview and, across all 16 **Experience**s at 320, 375, 414, 640, 768, and 1280 px widths, run a temporary dev-console script using `Range.getClientRects()` to count single-word last lines per **Paragraph** before and after the change. Target: zero single-word last lines after; record the before/after numbers in `_scratchpad/typewriter-orphan-words.md`.
2. In the same script, verify the glued two-word span's rendered width never exceeds the **Paragraph** measure at every tested width (no overflow risk).
3. Eyeball the modal on the longest (403-character) **Paragraph** at mobile and desktop widths: confirm the preview-to-blinking box shift is not jarring and the settle re-wrap reads as subtle; if not, apply the accepted fallback rather than shipping a jump.
4. Confirm copy-paste of a settled/static **Paragraph** yields byte-identical authored text (no NBSP/word joiner/invisible chars), find-in-page finds tail words, and a screen-reader inspection reads the **Paragraph** once without extra announcements.
5. Confirm animated typing still uses plain `text-wrap` with an unglued typed prefix, the sizer never lets text outgrow the reserved box, and settle returns the static **Manuscript** with glue and `text-pretty`.
6. Confirm SSR markup of the detail route contains complete plain **Paragraph**s once, uses `text-pretty`, and contains no animation machinery; confirm the **Manuscript** rhythm wrapper, measures, and alignment are unchanged.
7. Run the existing gates: tests, type-check, lint, translation validation/check, and build.

## Out of Scope

- Applying `text-pretty` or the glue to the animated **Typewriter** phase (`CaretLeadIn` / `AnimatedParagraph` dedicated typed span and sizer); that is a later gated experiment only if settle re-wrap is rejected.
- Other prose blocks and site copy: **Lead**s on static pages, summaries, headings (`h1..h6`), navigation, modal chrome, or any non-**Manuscript** text.
- Changing **Paragraph** chunking, sentence splitting, tail merging, typo planning, timing budgets, stagger, preview/lead-in durations, speeds, or caret/breath behavior.
- Retuning the mobile 35ch measure, desktop prose measure, alignment, vertical rhythm, or the global base paragraph rule.
- `text-wrap: balance`, `orphans`/`widows`, `hyphens: auto`, `text-align: justify`, `avoid-short-last-line`, container queries, viewport-dependent chunking, or word-level typing.
- Changing **Experience** data, translations, loaders, heads, projections, discovery/**Machine documents**, screenshots, skill chips, slider, modal shell, or any server-rendered **Surface** contract.
- New dependencies, browser-mode tests, jsdom/happy-dom/testing-library, Playwright, or visual-regression tooling.
- Creating implementation tickets or ADR/glossary amendments in this pass; no glossary term changes are needed because **Manuscript**, **Paragraph**, and **Typewriter** already cover the domain vocabulary, and this decision is easily reversible so no ADR is warranted.

## Further Notes

- Research basis: `_scratchpad/typewriter-orphan-words.md` (verified DOM structure - **Paragraph**s render plain text nodes with no per-word spans or inline-block chunk boxes; orphan words are purely a CSS line-breaking outcome; full knobs inventory; real corpus statistics: 73 **Paragraph**s, 45-403 characters, 4-6 per **Manuscript**; primary-source citations for `pretty`, `balance`, `orphans`/`widows`, `hyphens`, UAX #14 glue classes, and browser support).
- The pipeline fact that matters for consequences: **Manuscript** is used in the modal preview and settle as well as the static detail route and SSR, while blinking/typing uses the animated paragraph class, so the wrap-style difference shows up at two swap points, not just settle.
- Chosen defaults from grilling: static-only scope; quality bar is "no single-word last lines" with last-two-words glue plus `text-pretty` where supported; one settle re-wrap accepted after eyeball verification; other prose deferred; hyphenation off initially; two named classes sharing one geometry base; nowrap span glue rather than NBSP/word joiner; temporary dev-console browser matrix with before/after numbers recorded, no new test dependency.
- Prior decisions respected: ADR-0012 (SSR-first, plain visible **Manuscript**, sizer prefix stability), ADR-0011 (no reduced-motion gating), typewriter polish spec (shared rhythm wrapper, mobile-left/`sm`-centered measures, plain `text-wrap` on the animated path), and the existing surface test assertions.
