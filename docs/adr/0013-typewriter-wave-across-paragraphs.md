# ADR-0013: Typewriter plays as a staggered wave across Paragraphs

Status: accepted
Date: 2026-12-29

## Context

The Typewriter's sequential single-cursor performance (v1 and the Stage 1 polish) is composed and readable, but fitting a whole 841–1325-character Manuscript into the shared typing budget forces every character to arrive in roughly 11–25 ms. That compresses word and typo pauses and loses the signature "several typewriters at work" effect. The original reasons parallel typing felt chaotic — mid-sentence word-packed chunks, reflowing boxes, orphan tails, and excessive typos — are gone: the Manuscript is now 4–6 sentence-aligned Paragraphs, every box reserves its final size, carets are zero-width, and typos are limited to ~5–8 per Manuscript.

## Decision

The Typewriter has one production behavior: a concurrent staggered wave across every Paragraph. Paragraphs start top to bottom 300 ms apart with unbounded concurrency, each active Paragraph has its own zero-width blinking caret that appears on its empty box when its turn begins, and each Paragraph types at base human speed when it fits the shared 24-second typing budget (only unusually long Paragraphs are scaled to fit). Each Paragraph holds for 250 ms after its last character, then dims gently and drops its caret; the Stage 1 opening (800 ms full-Manuscript preview, 200 ms caret lead-in, typing start around 1 s) and settle to plain paragraphs are preserved. State remains one global derived atom that runs concurrent Paragraph streams and emits per-Paragraph snapshots; no `Atom.family`, per-instance atoms, or presets are introduced. The glossary definitions for **Typewriter** and **Paragraph** are updated to match.

## Considered Options

- **Sequential single-cursor Typewriter** (v1 and Stage 1): rejected as the forward behavior because its 24-second budget compresses typing to ~40–90 characters per second and makes the performance feel linear; kept in Git history and the earlier specs as the baseline.
- **Presets or concurrency/stagger knobs (Sequential, Duo, Trio, Wave)**: rejected to keep the engine and UX simple; there is no visitor need for alternate settings, and one fixed Wave behavior is easier to reason about and test.
- **`Atom.family` per Paragraph**: rejected for the same reasons as ADR-0012 — it memoizes atom objects, not state, while state lives in registry nodes with the shared registry's 400 ms idle TTL, reintroducing timing-dependent reopen behavior and SSR pollution hazards. Concurrent Paragraph streams inside the existing global atom give the same visual result with deterministic interruption and replay.
- **One continuous paragraph**: rejected earlier because real prose reads better as 4–6 sentence-aligned Paragraphs and the paragraph contract is shared across every Surface.

## Consequences

- The SSR-first contract, modal-only animation, hidden-text restrictions, and global-atom/no-family decisions remain governed by ADR-0012; only its single-cursor sequential performance parts are superseded.
- Visitors see 4–6 concurrent carets and non-linear reading order, traded deliberately for liveliness and human-speed typing; reserved boxes, sentence-aligned Paragraphs, zero-width carets, and limited typos keep it legible.
- Typical performances finish in roughly 18–25 seconds and the worst case stays bounded around 25 seconds open-to-settle.
- The Stage 1 preview/lead-in, rhythm wrapper, caret styling, dimming, accessibility contract, detail-route static behavior, and no-reduced-motion policy are unchanged.
