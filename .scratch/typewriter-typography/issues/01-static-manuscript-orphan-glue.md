# 01: Static Manuscript orphan-word glue

Part of the [typewriter typography spec](../spec.md).

**What to build:** Guarantee that no multi-word **Manuscript** **Paragraph** ends with a single orphan word on any screen size or browser, by binding its last two whitespace-separated words together in a non-breaking inline span on every static **Manuscript** render (server HTML, static **Experience** detail page, modal preview, modal settle). A small pure splitter returns the head text and the two-word tail (splitting on whitespace only, preserving punctuation, quotes, and diacritics); empty, whitespace-only, and single-word **Paragraph**s render unchanged with no span. The underlying text is byte-identical: no non-breaking space, word joiner, invisible character, or data mutation, so copy-paste, find-in-page, and screen-reader output stay unchanged. **Paragraph** geometry, measures, alignment, rhythm wrapper, and the animated **Typewriter** phases stay untouched (the static and animated classes keep their current `text-wrap` presentation for now). Extend the pure helper unit tests and the SSR surface markup tests (glue span markup, exact concatenated copy once, single-word no-span case, punctuated and Polish tail fixtures; adjust the plain-text extraction helper to read across the span without weakening copy assertions). Manual spot check confirms zero single-word last lines on mobile and desktop, no glued-pair overflow of the measure, clean selection/copy and screen-reader output, and all existing gates green.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] Static **Manuscript** renders bind the last two whitespace-separated words of every multi-word **Paragraph** in a `whitespace-nowrap` inline span, with the preceding text rendered as before and a single separating space.
- [x] Empty, whitespace-only, and single-word **Paragraph**s render the original string with no glue span.
- [x] The splitter splits on whitespace only and preserves every character (punctuation, closing quotes, Polish diacritics); no non-breaking space or word-joiner is inserted and authored content/data is untouched.
- [x] Pure splitter unit tests cover empty, whitespace-only, one word, exactly two words, many words, irregular whitespace, punctuation, and diacritics at the existing domain test seam.
- [x] SSR surface tests pin the glue markup contract on static **Manuscript** renders (detail route and default animated pre-mount render) and prove the concatenated plain text matches the authored **Paragraph**s exactly once; existing single-word/empty fixture behavior and plain-**Manuscript** no-machinery invariants remain asserted.
- [x] The test plain-text extraction helper reads across the glue span while keeping the "complete copy exactly once" guarantee intact.
- [x] Paragraph presentation, measures, alignment, vertical rhythm, animated **Typewriter** markup/classes, chunking, timing knobs, and SSR/hydration safety are unchanged.
- [x] Manual spot check at mobile and desktop widths confirms no single-word last lines, no glued-pair overflow of the measure, clean copy-paste/find-in-page/screen-reader behavior, and no new layout-shift regressions beyond the accepted single settle re-wrap.
- [x] The existing test suite, type-check, lint, translation checks, and build pass.

## Comments

- Implementation on 2026-12-30: added pure `splitOrphanTail` with `OrphanTail` contract, wired static `Manuscript` to bind final two words in a `whitespace-nowrap` span, and extended domain and SSR surface tests. Headless Chrome spot check across all 16 experiences at 375 px and 1280 px found zero single-word last lines, no glued-pair overflow, and no invisible characters. Verified `npm test` (56 files, 261 tests), `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, and `npm run build`.
