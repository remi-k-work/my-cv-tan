# 04: Gentle completed-Paragraph emphasis

Part of the [typewriter polish spec](../spec.md).

**What to build:** Completed **Paragraph**s keep their full visible text but render the `aria-hidden` typed span at about 75% opacity with a short color/opacity transition; the active **Paragraph** stays at full strength, future **Paragraph**s stay empty in reserved space, and the `opacity-0` full-text sizer is never dimmed or altered. During the breath handoff the just-completed **Paragraph** is treated as completed and gently dimmed while the caret sits on the next empty **Paragraph**. The final **Paragraph** stays at full strength through its closing breath, and settle returns the plain full-opacity **Manuscript** with no lingering transition or dimmed state. Readability/contrast of dimmed text on the modal surface is verified manually.

**Blocked by:** 03 — Zero-width caret with breath handoff

**Status:** ready-for-agent

- [ ] Completed **Paragraph** typed spans render at about 75% opacity with a short transition while remaining fully readable.
- [ ] The active **Paragraph** stays full strength; future **Paragraph**s remain empty inside reserved space; the sizer is untouched.
- [ ] During breath handoff the just-completed **Paragraph** is dimmed as completed while the caret sits on the next empty **Paragraph**.
- [ ] The final **Paragraph** remains full strength through its closing breath, and settle restores plain full-opacity **Manuscript** markup with no transition state.
- [ ] SSR markup is unchanged apart from the shared rhythm wrapper and stays free of animation and dimming machinery.
- [ ] Manual production-build verification confirms readable contrast, correct emphasis across typing and breath, and clean settle.
- [ ] The existing test suite, type-check, lint, translation checks, and build pass.
