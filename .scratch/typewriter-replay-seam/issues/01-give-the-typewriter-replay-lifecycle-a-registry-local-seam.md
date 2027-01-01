# 01: Give the Typewriter replay lifecycle a registry-local seam

Part of the [typewriter-replay-seam spec](../spec.md).

**What to build:** Deepen the Typewriter state module into one registry-local replay seam. It owns the replay lifecycle behind a single writable replay atom: reading it yields the resolved playback with `preview` as the initial, no-input, and failure fallback, and writing it accepts explicit `Publish` (carrying the **Manuscript** text) and `Clear` commands. The input atom and stream atom stay private, the old input-atom and derived-atom exports retire, and the playback stream atom becomes a plain module-scope atom requiring only the registry rendering it — no shared client runtime or shared **Atom Registry** identity. Publishing always starts a fresh performance from `preview`, including a repeated publish of the same **Manuscript** while active, which needs an internal per-publish change marker because equal values would otherwise not invalidate; clearing interrupts the running stream and returns to `preview`; the derived atom keeps its preview reset. A thin hook in the Typewriter hooks folder owns the layout effect — one `Publish` on mount and on **Manuscript** change, one `Clear` on unmount — and returns playback only. The animated **Typewriter** uses the hook while keeping the mounted-only SSR gate, the **Paragraph** split, and phase rendering. Add fresh-`AtomRegistry` lifecycle tests using fake timers (no React mounting) covering initial preview, publish starting playback, clear interrupting to preview, reopen replaying from preview with no leftover text, **Manuscript** change restart, duplicate-publish restart, stream interruption, short idle-TTL independence, independent state across fresh registries, and operation without the shared client runtime. Existing domain playback-stream, planning, helper, and SSR surface tests stay unchanged and green.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The Typewriter state module exposes one writable replay atom whose read is resolved playback with `preview` as the initial, no-input, and failure fallback.
- [ ] The replay atom's write accepts `Publish` with the **Manuscript** text and `Clear`, following the repository's tagged-enum model idiom.
- [ ] The input atom, stream atom, and derived playback atom stay private; the previous input-atom and derived playback atom exports are retired.
- [ ] The playback stream atom is a plain module-scope atom that requires only the registry rendering it and no longer depends on the shared client runtime or shared registry identity.
- [ ] Publishing always starts a fresh performance from `preview`, including a repeated publish of the same **Manuscript** while active, using an internal per-publish change marker.
- [ ] Clearing interrupts the running stream and returns to `preview`; the derived playback atom keeps resetting to `preview` before a fresh stream starts.
- [ ] A single module-scope derived playback atom remains; no `Atom.family`, per-instance atom, or factory is introduced.
- [ ] A thin hook in the Typewriter hooks folder owns the layout effect, sends one `Publish` on mount and on a **Manuscript** change, sends one `Clear` on unmount, and returns playback only.
- [ ] The animated **Typewriter** uses the hook, keeps the mounted-only SSR gate, the **Paragraph** split, and phase rendering, and no longer touches atoms or unwraps results.
- [ ] New fresh-`AtomRegistry` lifecycle tests with fake timers cover initial preview, publish, clear, reopen replay, **Manuscript** change restart, duplicate-publish restart, stream interruption, short idle-TTL independence, independent registries, and operation without the shared client runtime.
- [ ] Existing domain playback-stream, planning, helper, and SSR surface tests stay unchanged and green.
- [ ] No new React mount, component, browser, or middleware test harness is introduced.
- [ ] Typecheck, lint, and the full test suite are green.

## Comments
