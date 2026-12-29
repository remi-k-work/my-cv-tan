# 02: Preview → caret lead-in → typing opening

Part of the [typewriter polish spec](../spec.md).

**What to build:** The modal's sequential **Typewriter** opens with a perceptible client-only sequence: the full static **Manuscript** previews for about 800 ms while the article rises, the reserved space becomes empty with a caret at the start of the first **Paragraph** for about 200 ms, and typing begins around 1 second as the rise ends. The **Typewriter** atom is not read during preview or lead-in, SSR and hydration still render the plain **Manuscript**, and the typing budget is reduced to 24 seconds so open-to-settle stays around 25 seconds. The caret remains visibly anchored at the first **Paragraph** through lead-in and the pre-first-frame waiting state with no gap. Changing the selected **Experience** while mounted restarts the phase at preview, and closing/reopening replays deterministically without registry-TTL dependence. Preview hold, caret lead-in, and typing-budget values live in the Typewriter domain constants.

**Blocked by:** 01 — Shared Paragraph rhythm across the Manuscript

**Status:** implemented

- [x] Opening phase timeline renders full plain **Manuscript** preview (~800 ms), then empty reserved-space caret lead-in (~200 ms), then typing starting around 1 s.
- [x] The preview and lead-in are client-only; SSR, hydration, and pre-mount render the plain **Manuscript** and never read the **Typewriter** atom.
- [x] Typing budget is 24,000 ms, keeping open-to-settle at roughly 25 s, with existing duration-bound domain tests still green.
- [x] The caret is visible on the first **Paragraph** throughout lead-in and the initial waiting state before the first typed frame.
- [x] Selecting a different **Experience** resets the phase to preview; closing and reopening replays from the preview deterministically.
- [x] The existing modal rise, dialog transition, skill-chip stagger, frame contract, sentinel, typo behavior, and breath duration are unchanged.
- [x] Manual production-build verification confirms the visible preview → blink/caret → typing sequence and the ~25 s total duration.
- [x] The existing test suite, type-check, lint, translation checks, and build pass.

## Comments

- Implementation on 2026-12-29: added `PREVIEW_HOLD_MILLIS` (800 ms) and `CARET_LEAD_IN_MILLIS` (200 ms) beside the 24,000 ms `TYPING_BUDGET_MILLIS`; split the client-only **Typewriter** into preview (`Manuscript`) → caret lead-in (empty reserved-space paragraphs with the caret anchored on the first) → typing (`AnimatedTypewriter`, which alone reads the atom). The pre-first-frame waiting state now anchors the caret on paragraph 0, and the modal keys the **Typewriter** by `experience.slug` so an **Experience** change remounts at preview. Verified `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm test -- run` (56 files, 247 tests), and `npm run build`.
- Manual production-build verification on 2026-12-29 (preview + headless Chrome): opening shows the plain **Manuscript** preview until ~844 ms, then empty reserved-space paragraphs with the caret anchored on paragraph 0 (no missing or misplaced caret samples) for ~264 ms, then the first typed character at ~1.108 s. Closing and reopening both immediately and after a pause replays plain preview → caret lead-in → typing at ~0.84 s / ~1.07–1.09 s. Domain `TestClock` measurement of the production Manuscript lasts 23.9–24.1 s; headless Chrome on this Windows host measured ~36 s wall clock because sub-16 ms `setTimeout` holds quantize to the ~15.6 ms OS timer tick (verified with a standalone timer check), while the configured 800 + 200 + 24,000 ms budget is ~25 s under normal timer resolution.
