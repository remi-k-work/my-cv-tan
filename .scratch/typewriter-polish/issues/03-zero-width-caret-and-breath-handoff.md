# 03: Zero-width caret with breath handoff

Part of the [typewriter polish spec](../spec.md).

**What to build:** The active caret renders as a zero-width overlay with an absolutely positioned blinking glyph, so it adds no advance width, never wraps onto a new line, and never increases line height at a **Paragraph** edge. It keeps the existing 3-second color-cycle blink and remains `aria-hidden`. During the inter-**Paragraph** breath, the caret moves to the start of the next empty **Paragraph** (leading the eye) while the completed **Paragraph** stays visible in its own box. The final **Paragraph** keeps its caret through the trailing closing breath until settle, and on settle no caret remains. The handoff is derived from the existing sequential `{index, text}` frames; no frame shape, sentinel, stream event, or breath-duration change is introduced.

**Blocked by:** 02 — Preview → caret lead-in → typing opening

**Status:** implemented

- [x] Caret is a zero-width overlay that cannot wrap to a new line or change line height at a line edge, and remains `aria-hidden`.
- [x] Existing 3-second color-cycle blink is retained with no new blink curve or glow.
- [x] During inter-**Paragraph** breath the caret appears at the start of the next empty **Paragraph** while the completed **Paragraph** stays visible.
- [x] The final **Paragraph** keeps its caret through the closing breath, and settle removes the caret and all animated machinery.
- [x] Sequential frame contract, `NOT_STARTED` sentinel, breath duration, and typo behavior are unchanged; domain tests stay green.
- [x] Manual production-build verification at 320, 375, 768, and 1280 px confirms no caret wrapping, no line-height or layout shift, and clear handoff behavior.
- [x] The existing test suite, type-check, lint, translation checks, and build pass.

## Comments

- Implementation on 2026-12-29: rendered the caret as an `aria-hidden` zero-width inline anchor with an absolutely positioned `animate-cursor-blink` glyph, reusing the existing 3-second color-cycle blink. An empty anchor carries a zero-width no-break strut so it stays on the text baseline through the empty lead-in and handoff states without adding width or a wrap opportunity once text is present. The animated view derives the breath handoff from the existing `{index, text}` frame: when the current **Paragraph** matches its full text (ignoring the trailing typing space) while the stream is running, the caret moves to the next empty **Paragraph**; the final **Paragraph** keeps its caret until the stream settles back to the plain **Manuscript** with no caret or animation machinery. No frame shape, sentinel, stream event, breath duration, typo behavior, or domain test seam changed.
- Manual production-build verification on 2026-12-29 (headless Chrome against the production preview, at 320, 375, 768, and 1280 px): the caret anchor layout width stayed zero, paragraph heights/widths and rhythm positions matched across preview, typing, and settle, and no caret overlapped a previous line or left its **Paragraph**. All 6 inter-Paragraph handoffs per viewport moved the caret to the next empty **Paragraph** while the completed one stayed visible; the final **Paragraph** retained its caret through the ~530 ms closing breath; settle removed the caret, grid, sizer, and `aria-hidden` typed spans. Verified `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm test -- run` (56 files, 247 tests), and `npm run build`.
