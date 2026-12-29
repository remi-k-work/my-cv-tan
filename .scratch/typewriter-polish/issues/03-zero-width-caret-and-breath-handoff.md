# 03: Zero-width caret with breath handoff

Part of the [typewriter polish spec](../spec.md).

**What to build:** The active caret renders as a zero-width overlay with an absolutely positioned blinking glyph, so it adds no advance width, never wraps onto a new line, and never increases line height at a **Paragraph** edge. It keeps the existing 3-second color-cycle blink and remains `aria-hidden`. During the inter-**Paragraph** breath, the caret moves to the start of the next empty **Paragraph** (leading the eye) while the completed **Paragraph** stays visible in its own box. The final **Paragraph** keeps its caret through the trailing closing breath until settle, and on settle no caret remains. The handoff is derived from the existing sequential `{index, text}` frames; no frame shape, sentinel, stream event, or breath-duration change is introduced.

**Blocked by:** 02 — Preview → caret lead-in → typing opening

**Status:** ready-for-agent

- [ ] Caret is a zero-width overlay that cannot wrap to a new line or change line height at a line edge, and remains `aria-hidden`.
- [ ] Existing 3-second color-cycle blink is retained with no new blink curve or glow.
- [ ] During inter-**Paragraph** breath the caret appears at the start of the next empty **Paragraph** while the completed **Paragraph** stays visible.
- [ ] The final **Paragraph** keeps its caret through the closing breath, and settle removes the caret and all animated machinery.
- [ ] Sequential frame contract, `NOT_STARTED` sentinel, breath duration, and typo behavior are unchanged; domain tests stay green.
- [ ] Manual production-build verification at 320, 375, 768, and 1280 px confirms no caret wrapping, no line-height or layout shift, and clear handoff behavior.
- [ ] The existing test suite, type-check, lint, translation checks, and build pass.
