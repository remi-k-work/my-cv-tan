# 01: Collapse the Typewriter service

**What to build:** A maintainer can add or change typewriter animation behavior through one production-facing stream function. The stateless service, its runtime layer, and the service lookup are gone. The typewriter atom consumes the stream directly and keeps its per-text memoization. Frame-level tests still cover the deletion edge cases, and one composed test covers the path from text to the final frame. Animation timing, typo behavior, cursor, and SSR output are unchanged.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] The typewriter animation is exposed as one `typewriterStream(fullText)` production function; no production caller crosses a `Context.Service`.
- [x] The runtime client no longer registers a Typewriter layer.
- [x] The typewriter atom consumes the stream directly and still memoizes one atom per text.
- [x] Frame-level tests cover per-character typing, deletion, pause, delete-from-empty, and astral characters without a service layer.
- [x] A composed stream test runs from text to the final typed frame (the input plus its trailing word space).
- [x] Animation timing, typo behavior, cursor, and SSR output are unchanged.
- [x] Type-check, lint, the full test suite, and the production build pass.

## Result

Replaced the stateless `Typewriter` service with `src/features/typewriter/domain/stream.ts`. `run` stays exported for frame-level tests, `typewriterStream(fullText)` composes planning and playback for production, and `expandOp` stays private. The atom consumes the stream directly, `RuntimeClient` no longer registers a layer, and the old service plus its test file are gone. The frame tests moved to the domain, and the composed test covers text-to-terminal-frame. Type-check, lint, the full suite (43 files / 189 tests), `gt:check`, and the production build pass.
