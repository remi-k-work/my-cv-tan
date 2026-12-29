# 01: Wave Typewriter with concurrent Paragraphs and per-Paragraph snapshots

Part of the [typewriter parallel spec](../spec.md).

**What to build:** Replace the sequential single-cursor **Typewriter** with one Wave-only performance end to end. Every non-empty **Paragraph** types concurrently, starting in a top-to-bottom staggered wave 300 ms apart, at base human speed with normal word and typo pauses; only an unusually long **Paragraph** is scaled to fit the shared 24-second typing budget, which includes the full stagger span and a 250 ms unscaled finish hold per **Paragraph**. The wave stream emits per-**Paragraph** snapshot state (visible text plus `pending` / `active` / `completed` status, with an empty all-pending sentinel) instead of a single current frame. At each **Paragraph**'s turn start an active empty state lets its own zero-width blinking caret appear on its empty reserved box before the first character; after its last character it holds active at full strength with the caret resting for 250 ms, then becomes completed, dims its typed span to about 75% opacity, and drops its caret. Pending **Paragraph**s stay empty in reserved space, active ones stay full strength, and settle returns the plain static **Manuscript**. Keep the Stage 1 opening unchanged (800 ms full-**Manuscript** preview, 200 ms single-caret lead-in on the first **Paragraph**, typing start around 1 s, atom unread until typing), preserve the shared rhythm wrapper, responsive **Paragraph** presentation, accessibility markup, modal entrance, detail-route static behavior, and no-reduced-motion policy. The single global derived atom continues to read the selected **Experience** and interrupt/replay deterministically with no `Atom.family` or presets; remove the sequential sequence composition, sequential breath handoff UI, and obsolete sequential contract/tests. Existing SSR and planning tests stay green, and the domain stream seam covers the new Wave contract.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Wave is the only production **Typewriter** behavior; sequential stream composition, breath-handoff UI, presets, and concurrency/stagger knobs are removed.
- [ ] All non-empty **Paragraph**s run concurrently with 300 ms top-to-bottom stagger and each **Paragraph**'s frames remain internally ordered.
- [ ] Each **Paragraph** emits active empty state at its turn start, types at base human speed when it fits the shared cap, holds active full text for 250 ms, then becomes completed; long **Paragraph**s scale to fit the 24 s typing budget and typical performances finish around 18–25 s with a ~25 s worst case.
- [ ] Each active **Paragraph** shows its own zero-width blinking caret from its empty turn start through typing and finish hold; completed **Paragraph**s dim to ~75% opacity and lose their caret; pending **Paragraph**s stay empty in reserved boxes.
- [ ] Stage 1 preview/lead-in/settle, rhythm wrapper, responsive presentation, accessibility, modal rise/skill stagger, and detail-route SSR-first behavior are preserved unchanged.
- [ ] The single global derived atom emits per-**Paragraph** snapshots with an empty sentinel, stays unread on SSR/hydration/preview/lead-in, interrupts all concurrent streams on selection change, and replays deterministically.
- [ ] Domain stream tests cover stagger, concurrency, per-**Paragraph** status transitions, finish hold, budget bounds, empty inputs, and sentinel; existing planning and SSR tests stay green.
- [ ] Manual production-build verification confirms concurrent carets, human pacing, zero layout shift, dimming readability, deterministic replay, and clean settle at mobile and desktop widths.
- [ ] The existing test suite, type-check, lint, translation checks, and build pass.
