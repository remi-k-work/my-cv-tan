# 01: Sentence-aligned Paragraphs for every Manuscript

Part of the [typewriter spec](../spec.md).

**What to build:** Reading any **Experience** shows its **Manuscript** laid out as sentence-aligned **Paragraph**s instead of word-packed chunks. Whole sentences are packed greedily up to the 80-character limit, a sentence boundary only starts a new **Paragraph** when followed by an uppercase letter or the end of the text (so Polish abbreviations like "np." / "tzw." / "tzn." do not split), and any trailing **Paragraph** shorter than 28 characters is merged into its predecessor until the tail is no longer short. A single sentence longer than the limit stays whole as an oversized **Paragraph**. Whitespace is normalized, empty or whitespace-only text yields no **Paragraph**s, and reassembling the **Paragraph**s with single spaces preserves every word. The old word chunker and its tests are removed; both the **Experience** modal and the detail route lay out the sentence-aligned **Paragraph**s. SSR first paint still carries the complete **Manuscript**.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] The **Manuscript** splits on sentence boundaries, with a boundary recognized only after sentence-ending punctuation (optionally followed by a closing quote or bracket) and whitespace when the next non-space character is uppercase or end of text.
- [x] Whole sentences pack greedily into **Paragraph**s up to `MAX_CHUNK_LENGTH = 80`; a single longer sentence stays one oversized **Paragraph**.
- [x] A trailing **Paragraph** shorter than `MIN_CHUNK_LENGTH = 28` merges into its predecessor, repeating until the tail is not short or only one **Paragraph** remains.
- [x] Whitespace runs are normalized so no **Paragraph** starts or ends with whitespace; empty/whitespace-only text produces no **Paragraph**s; reassembly preserves every word.
- [x] The word chunker is removed from the codebase and its tests are replaced with sentence-chunker tests covering packing, orphan merge, oversized sentence, abbreviation safety, normalization, reassembly, and empty input.
- [x] Both **Experience** surfaces render the sentence-aligned **Paragraph**s; SSR first paint still contains the complete **Manuscript**.
- [x] `npm run type-check`, `npm run lint`, and `npm test` pass.

## Comments

- Implementation on 2026-12-29: replaced `chunkTextByWords` with `chunkTextBySentences(text, maxLength, minChunkLength)` in `src/features/typewriter/domain/helpers.ts` and added `MIN_CHUNK_LENGTH = 28`; `ExperienceDetails` now chunks with `MAX_CHUNK_LENGTH` and `MIN_CHUNK_LENGTH`, so both the modal and detail surfaces render sentence-aligned paragraphs while Typewriter SSR still emits the complete text. Replaced the helper tests and added a surface test covering both Experience surfaces and complete SSR text. Verified `npm run type-check`, `npm run lint`, and `npm test` (56 files, 234 tests passing).
- Code review fixes on 2026-12-29: switched helpers to Effect `Array`/`Option` operations, measured chunk limits in Unicode code points via `charCount` (with an emoji limit test), made the page-constants limit test pass both `MAX_CHUNK_LENGTH` and `MIN_CHUNK_LENGTH`, and rewrote the surface test to read the detail surface's prose paragraphs and compare the modal surface against them. Verified `npm run type-check`, `npm run lint`, and `npm test` (56 files, 235 tests passing).
