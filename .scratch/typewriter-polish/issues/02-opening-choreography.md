# 02: Preview → caret lead-in → typing opening

Part of the [typewriter polish spec](../spec.md).

**What to build:** The modal's sequential **Typewriter** opens with a perceptible client-only sequence: the full static **Manuscript** previews for about 800 ms while the article rises, the reserved space becomes empty with a caret at the start of the first **Paragraph** for about 200 ms, and typing begins around 1 second as the rise ends. The **Typewriter** atom is not read during preview or lead-in, SSR and hydration still render the plain **Manuscript**, and the typing budget is reduced to 24 seconds so open-to-settle stays around 25 seconds. The caret remains visibly anchored at the first **Paragraph** through lead-in and the pre-first-frame waiting state with no gap. Changing the selected **Experience** while mounted restarts the phase at preview, and closing/reopening replays deterministically without registry-TTL dependence. Preview hold, caret lead-in, and typing-budget values live in the Typewriter domain constants.

**Blocked by:** 01 — Shared Paragraph rhythm across the Manuscript

**Status:** ready-for-agent

- [ ] Opening phase timeline renders full plain **Manuscript** preview (~800 ms), then empty reserved-space caret lead-in (~200 ms), then typing starting around 1 s.
- [ ] The preview and lead-in are client-only; SSR, hydration, and pre-mount render the plain **Manuscript** and never read the **Typewriter** atom.
- [ ] Typing budget is 24,000 ms, keeping open-to-settle at roughly 25 s, with existing duration-bound domain tests still green.
- [ ] The caret is visible on the first **Paragraph** throughout lead-in and the initial waiting state before the first typed frame.
- [ ] Selecting a different **Experience** resets the phase to preview; closing and reopening replays from the preview deterministically.
- [ ] The existing modal rise, dialog transition, skill-chip stagger, frame contract, sentinel, typo behavior, and breath duration are unchanged.
- [ ] Manual production-build verification confirms the visible preview → blink/caret → typing sequence and the ~25 s total duration.
- [ ] The existing test suite, type-check, lint, translation checks, and build pass.
