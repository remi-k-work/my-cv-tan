# 04: Gentle completed-Paragraph emphasis

Part of the [typewriter polish spec](../spec.md).

**What to build:** Completed **Paragraph**s keep their full visible text but render the `aria-hidden` typed span at about 75% opacity with a short color/opacity transition; the active **Paragraph** stays at full strength, future **Paragraph**s stay empty in reserved space, and the `opacity-0` full-text sizer is never dimmed or altered. During the breath handoff the just-completed **Paragraph** is treated as completed and gently dimmed while the caret sits on the next empty **Paragraph**. The final **Paragraph** stays at full strength through its closing breath, and settle returns the plain full-opacity **Manuscript** with no lingering transition or dimmed state. Readability/contrast of dimmed text on the modal surface is verified manually.

**Blocked by:** 03 — Zero-width caret with breath handoff

**Status:** implemented

- [x] Completed **Paragraph** typed spans render at about 75% opacity with a short transition while remaining fully readable.
- [x] The active **Paragraph** stays full strength; future **Paragraph**s remain empty inside reserved space; the sizer is untouched.
- [x] During breath handoff the just-completed **Paragraph** is dimmed as completed while the caret sits on the next empty **Paragraph**.
- [x] The final **Paragraph** remains full strength through its closing breath, and settle restores plain full-opacity **Manuscript** markup with no transition state.
- [x] SSR markup is unchanged apart from the shared rhythm wrapper and stays free of animation and dimming machinery.
- [x] Manual production-build verification confirms readable contrast, correct emphasis across typing and breath, and clean settle.
- [x] The existing test suite, type-check, lint, translation checks, and build pass.

## Comments

- Implementation on 2026-12-29: added a `isCompleted` state to `AnimatedParagraph` derived as `index < activeIndex`, so earlier **Paragraph**s and the just-completed one during the breath handoff dim to 75% opacity while the active and future **Paragraph**s stay at full strength. The `aria-hidden` typed span carries `transition-[color,opacity] duration-300 ease-in-out`; the `opacity-0` sizer remains untouched, the final **Paragraph** stays active through its closing breath, and settle still returns the plain `Manuscript`.
- Manual production-build verification on 2026-12-29 (headless Chrome against the production preview at 1280 and 375 px): completed typed spans reached 0.75 opacity with a 0.3 s color/opacity transition, active and future paragraphs stayed at opacity 1, every inter-**Paragraph** handoff dimmed the completed paragraph while the next empty one held the caret, the final **Paragraph** stayed full strength through its closing breath, and settle produced plain full-opacity paragraphs with `0s` transition duration and no dimming, sizer, grid, caret, or `aria-hidden` state. Dimmed white text on the `surface-1` modal background measured about 9.5:1 contrast. Verified `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm test -- run` (56 files, 247 tests), and `npm run build`.
- Code review fix on 2026-12-29: replaced the separate `isActive` and `isCompleted` booleans on `AnimatedParagraph` with one `ParagraphStatus` union (`pending` / `active` / `completed`) so the mutually exclusive paragraph states cannot be passed inconsistently. Re-verified the full gates.
