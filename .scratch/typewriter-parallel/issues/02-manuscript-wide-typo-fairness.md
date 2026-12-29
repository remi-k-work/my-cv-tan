# 02: Manuscript-wide typo fairness across concurrent Paragraphs

Part of the [typewriter parallel spec](../spec.md).

**What to build:** Compute the **Typewriter**'s typo probability once from the whole **Manuscript** character count using the existing target and maximum roll, then share that manuscript-level probability with every **Paragraph**'s script planning instead of letting each **Paragraph** derive its own cap. The whole **Manuscript** continues to average ~5–8 corrections regardless of how long individual **Paragraph**s are, while the existing swap/skip/insert typo kinds, pause, whole-word delete/retype, code-point-safe deletion, and concurrent Wave behavior remain unchanged. Extend the existing planning and stream coverage with varied and unusually long **Paragraph** lengths to prove the shared probability is applied.

**Blocked by:** 01 — Wave Typewriter with concurrent Paragraphs and per-Paragraph snapshots

**Status:** ready-for-agent

- [ ] Typo probability is computed once per **Manuscript** from total character count and passed into every **Paragraph**'s script plan.
- [ ] A whole **Manuscript** still averages ~5–8 corrections even when individual **Paragraph** lengths vary, including an unusually long **Paragraph** that would previously have capped independently.
- [ ] Existing whole-word correction, swap/skip/insert typo kinds, pauses, code-point-safe deletion, and Wave pacing/state behavior are unchanged.
- [ ] Planning and stream tests cover the manuscript-level probability across varied paragraph lengths, and the existing test suite, type-check, lint, translation checks, and build pass.
