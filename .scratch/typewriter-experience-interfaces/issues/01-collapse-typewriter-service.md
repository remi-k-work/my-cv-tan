# 01: Collapse the Typewriter service

**What to build:** A maintainer can add or change typewriter animation behavior through one production-facing stream function. The stateless service, its runtime layer, and the service lookup are gone. The typewriter atom consumes the stream directly and keeps its per-text memoization. Frame-level tests still cover the deletion edge cases, and one composed test covers the path from text to the final frame. Animation timing, typo behavior, cursor, and SSR output are unchanged.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The typewriter animation is exposed as one `typewriterStream(fullText)` production function; no production caller crosses a `Context.Service`.
- [ ] The runtime client no longer registers a Typewriter layer.
- [ ] The typewriter atom consumes the stream directly and still memoizes one atom per text.
- [ ] Frame-level tests cover per-character typing, deletion, pause, delete-from-empty, and astral characters without a service layer.
- [ ] A composed stream test runs from text to a terminal frame equal to the full text.
- [ ] Animation timing, typo behavior, cursor, and SSR output are unchanged.
- [ ] Type-check, lint, the full test suite, and the production build pass.
