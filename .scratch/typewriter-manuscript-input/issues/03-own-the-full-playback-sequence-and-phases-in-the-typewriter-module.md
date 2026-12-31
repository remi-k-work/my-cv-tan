# 03: Own the full playback sequence and phases in the Typewriter module

Part of the [typewriter-manuscript-input spec](../spec.md).

**What to build:** A Typewriter domain playback stream emits the complete playback sequence — 800 ms preview hold, 200 ms caret lead-in, wave performance, settle — as one combined playback state with explicit `preview`, `blinking`, `typing`, and `settled` phases carrying **Paragraph** snapshots. The module-scope playback atom becomes a thin adapter over the explicit input atom, while the UI renders playback state and keeps only the mounted-only SSR gate; the React phase state and timers are removed. A **Manuscript** prop change while mounted restarts playback from `preview`, and the Experience modal drops its keyed remount for selection changes. One module-scope derived playback atom remains; no `Atom.family` or per-instance atom is introduced. New `TestClock` domain playback-stream tests cover phase order and durations, first typed frame, settle, and empty or whitespace-only **Manuscript** behavior; existing wave, planning, helper, and surface tests remain green.

**Blocked by:** 02 (give Typewriter and Manuscript an explicit Manuscript input)

**Status:** implemented

- [x] The Typewriter domain exposes a playback stream emitting the full sequence as one combined playback state with explicit `preview`, `blinking`, `typing`, and `settled` phases and **Paragraph** snapshots during typing.
- [x] The module-scope playback atom is a thin adapter over the explicit input atom; the UI renders playback state and keeps only the mounted-only SSR gate, with no React phase state or phase timers remaining.
- [x] A **Manuscript** prop change while mounted restarts playback from `preview`; the Experience modal no longer needs a keyed remount for selection changes.
- [x] Deterministic replay on reopen is preserved through clearing the explicit input on unmount; one module-scope derived playback atom remains, with no `Atom.family` or per-instance atom.
- [x] New `TestClock` domain playback-stream tests assert phase order and durations, the first typed frame, settle, and empty or whitespace-only **Manuscript** behavior.
- [x] Existing wave, planning, helper, SSR, and static surface tests pass; typecheck, lint, and tests are green.

## Comments

- Implementation on 2026-12-31: added `TypewriterPlayback` phases and `typewriterPlayback` in the domain stream (800 ms preview hold, 200 ms caret lead-in, wave mapped to typing snapshots, explicit settled phase). `typewriterAtom` now adapts `typewriterInputAtom` to playback and resets to `PREVIEW_PLAYBACK` on input changes; `Typewriter` renders the playback phase with only the mounted SSR gate, publishes the input in a single effect without keying by Manuscript, and no longer owns React phase state or timers. Added `TestClock` playback-stream tests for phase order/durations, first typing frame, explicit settle, and empty/whitespace-only manuscripts. Verified `npm run type-check`, `npm run lint`, and `npm test` (58 files, 274 tests). Review fixes: the settled-phase test now covers multiple Paragraphs, the stream reuses `PREVIEW_PLAYBACK`, the unused phase alias was removed, duplicate timing assertions were trimmed, and input publication moved to a layout effect so a Manuscript change cannot paint the new Paragraphs with the previous playback.
