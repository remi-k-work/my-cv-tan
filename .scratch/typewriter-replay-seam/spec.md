# Typewriter replay lifecycle behind one registry-local seam

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

The **Typewriter**'s deterministic replay guarantee is spread across three owners. The animated **Typewriter** component publishes and clears the explicit **Manuscript** input from a React layout effect and unwraps the playback result itself. The Typewriter state module owns a module-scope input atom and a derived playback atom that resets itself to `preview`. The playback atom is built through the shared client runtime, which provisions the shared **Atom Registry** with its 400 ms idle TTL plus unrelated services, even though the playback stream needs no service beyond the registry it runs in.

From the site owner's perspective, the modal **Typewriter** plays and replays correctly today. The cost is maintainability and confidence: ADR-0012's replay guarantee — open from `preview`, interrupt on unmount, replay with no leftover text on reopen, restart on a **Manuscript** change — has no exercised seam. Tests reach only the pure domain playback stream and server-rendered markup, and the previous `typewriter-manuscript-input` spec deliberately added no registry replay test. The UI must know how to publish and clear an input atom, and the **Typewriter** is coupled to the shared client runtime and registry timing for no functional reason.

## Solution

Deepen the Typewriter state module into one registry-local replay seam. It owns the replay lifecycle behind a single writable replay atom: reading it yields the resolved playback state, and writing it accepts explicit lifecycle commands — publish a **Manuscript** or clear it. The input atom and the stream atom stay private. The playback atom becomes a plain module-scope stream atom that requires only the registry rendering it, no longer depending on the shared client runtime or the shared **Atom Registry** identity. Publishing always starts a fresh performance from `preview`, even for the same **Manuscript** while active, and clearing interrupts the running stream and returns to `preview`.

A thin React hook owned by the Typewriter feature carries the layout-effect binding: it publishes once on mount and on a **Manuscript** change, clears once on unmount, and returns playback only. The animated **Typewriter** keeps the mounted-only SSR gate, the **Paragraph** split for rendering, and its phase views; it no longer touches the input atom, writes atoms, or unwraps a result. The SSR-first contract, the modal-only performance, and every animation timing, wave, typo, **Paragraph**, and markup behavior stay unchanged.

New lifecycle tests drive the replay atom through a fresh **Atom Registry** without mounting React, using fake timers to advance past the opening hold. ADR-0012 is amended in place to record the replay ownership and registry-local atom; the `typewriter-manuscript-input` spec's testing decision receives a dated superseding note. ADR-0013 and the glossary stay unchanged.

## User Stories

1. As a future maintainer, I want the **Typewriter** replay lifecycle owned by one module seam, so that understanding or changing replay does not require tracing a UI effect, two exported atoms, and the shared runtime.
2. As a future maintainer, I want the replay seam to live in the existing Typewriter state module, so that no new feature folder, service layer, or file rename is introduced.
3. As a future maintainer, I want one public writable replay atom whose read is playback and whose write accepts lifecycle commands, so that callers speak the replay lifecycle rather than an internal input atom.
4. As a future maintainer, I want the replay commands to be explicit `Publish` and `Clear` values, so that the lifecycle vocabulary matches the existing publish/clear input behavior.
5. As a future maintainer, I want the input atom and the stream atom kept private, so that no caller can bypass the replay contract.
6. As a future maintainer, I want the old input-atom and derived-atom exports retired, so that no parallel way to drive playback remains.
7. As a future maintainer, I want the replay atom's read to expose resolved playback state with `preview` as the initial, no-input, and failure fallback, so that the UI and tests do not unwrap a result wrapper.
8. As a future maintainer, I want publishing a **Manuscript** to always start a fresh performance from `preview`, so that replay does not depend on a caller clearing first.
9. As a future maintainer, I want publishing the same **Manuscript** again while active to restart from `preview` too, so that the seam's replay guarantee does not rely on value equality suppressing invalidation.
10. As a future maintainer, I want the internal input to carry a per-publish change marker, so that a repeated `Publish` invalidates the derived playback even when the **Manuscript** text is equal.
11. As a future maintainer, I want clearing to invalidate the derived playback, interrupt the running stream, and return immediately to `preview`, so that closing the modal can never leave a live performance behind.
12. As a future maintainer, I want a **Manuscript** change while active to restart from `preview` and interrupt the previous stream, so that a mounted **Typewriter** is self-contained.
13. As a future maintainer, I want the preview reset to remain owned by the derived playback atom, so that any input change resets to `preview` before the fresh stream starts.
14. As a future maintainer, I want the playback atom to be a plain module-scope stream atom requiring only the registry it runs in, so that the **Typewriter** no longer depends on the shared client runtime or the shared **Atom Registry** identity.
15. As a future maintainer, I want the **Typewriter** state module to stop importing the client runtime, so that its unrelated services and memo map are not provisioned for the animation.
16. As a future maintainer, I want the shared **Atom Registry** configuration left untouched for other atoms, so that only the **Typewriter** sheds the coupling.
17. As a future maintainer, I want the single module-scope derived playback atom preserved with no `Atom.family` and no per-instance atom or factory, so that the repository's atom idiom and stable references stay intact.
18. As a future maintainer, I want the React layout-effect binding in a Typewriter hook, so that the UI does not own the publish/clear handshake.
19. As a future maintainer, I want the hook to publish once on mount, publish once on a **Manuscript** change, and clear once on unmount, so that no redundant clear-then-publish double invalidation occurs on a prop change.
20. As a future maintainer, I want the hook to return playback only, so that it stays a thin binding and the UI keeps computing **Paragraph**s from the **Manuscript** prop for rendering.
21. As a future maintainer, I want the animated **Typewriter** to use the hook and keep only the mounted-only SSR gate and phase rendering, so that the component no longer imports atom hooks, writes atoms, or unwraps results.
22. As a future maintainer, I want the SSR gate to stay in the UI, so that server render and hydration keep the plain **Manuscript** and never read the replay atom.
23. As a visitor opening the **Experience** modal, I want the preview, caret lead-in, wave performance, and settle to stay unchanged, so that the accepted animation is invisible to this refactor.
24. As a visitor opening the modal again, I want playback to replay deterministically from `preview` with no leftover text from the previous performance, so that reopening behavior is unchanged.
25. As a visitor with an empty or whitespace-only **Manuscript**, I want no **Paragraph**s and no cursor to render, so that empty content stays clean.
26. As a search crawler or AI fetcher, I want every server-rendered **Surface** to keep publishing the complete plain **Manuscript** once with no hidden duplicate or mid-animation prefix, so that SEO/GEO behavior is unchanged.
27. As a visitor, I want the animation to remain modal-only and client-only, so that the SSR-first contract stays intact.
28. As a reviewer, I want fresh-**Atom Registry** lifecycle tests driving the replay atom without mounting React, so that the replay guarantee has an exercised seam at the highest available point.
29. As a reviewer, I want the lifecycle tests to cover initial preview, publish starting playback, clear interrupting to preview, reopen replaying with no leftover text, a **Manuscript** change restarting from preview, a duplicate publish restarting from preview, and stream interruption, so that every replay branch is pinned.
30. As a reviewer, I want the lifecycle tests to prove independence from short idle TTL and from the shared client runtime, so that the registry-local atom contract is pinned.
31. As a reviewer, I want the lifecycle tests to use fake timers with a fresh registry, so that they stay fast and deterministic without waiting through the opening hold in real time.
32. As a reviewer, I want existing domain playback-stream, planning, and helper tests unchanged and green, so that the phase sequence and timing contract stay covered at their existing seam.
33. As a reviewer, I want existing SSR and route-surface tests unchanged and green, so that the plain **Manuscript**, zero-atom-read, and static/animated surface assertions remain protected.
34. As a reviewer, I want no React mount, component, browser, or middleware test harness introduced, so that the hook stays a thin untested binding over the state seam.
35. As a future maintainer, I want ADR-0012 amended in place with the replay seam ownership, registry-local playback atom, resolved playback and command contract, duplicate-publish restart, single-publish hook sequence, and fresh-registry test seam, so that the decision record explains why the atom is not on the shared runtime.
36. As a future maintainer, I want the `typewriter-manuscript-input` spec's testing decision to receive a dated superseding note pointing at this seam, so that the earlier decision not to test registry replay does not contradict the new tests.
37. As a future maintainer, I want ADR-0013 and the glossary unchanged, so that the wave decision and the **Typewriter**, **Manuscript**, and **Paragraph** definitions remain the source of truth.
38. As a site owner, I want no visitor-visible content, URL, schema, translation, dependency, or runtime configuration change, so that this work has no product-side cost.
39. As a future maintainer, I want all edited and new code to follow Effect module conventions for value operations, so that ADR-0008 remains respected.
40. As a developer, I want typecheck, lint, and the full test suite green after each slice, so that the deepening is verified incrementally before commit.

## Implementation Decisions

### Placement and ownership

- The replay seam deepens the existing Typewriter state module in place. No new feature folder, no service layer, no file rename, and no changes to the shared atom registry provider or client runtime module.
- The state module owns the replay lifecycle: publish, clear, preview reset, stream interruption, and replay. The React binding lives in the Typewriter feature's hooks folder per ADR-0009.
- The animated **Typewriter** keeps the mounted-only SSR gate, the **Paragraph** split for rendering, and the phase views; it calls the hook and no longer touches atoms or unwraps results.
- One module-scope derived playback atom remains. No `Atom.family`, no per-instance atom, and no factory is introduced.

### Replay atom interface

- The public seam is one writable replay atom. Reading it yields the resolved `TypewriterPlayback`; writing it accepts a lifecycle command.
- The command type is a tagged enum with `Publish` carrying the **Manuscript** text and `Clear` carrying no payload, following the repository's existing tagged-enum model idiom.
- Resolved playback maps the stream's initial, no-input, and failure states to the `preview` playback, preserving the current fallback behavior. The UI no longer handles `AsyncResult`.
- The input atom, the stream atom, and the derived playback atom stay private to the state module. The previous exported input atom and derived playback atom are retired.
- The stream atom becomes a plain module-scope stream atom rather than a runtime-provisioned atom, because the playback stream requires no service beyond the registry. The shared registry's configuration stays as it is.
- The input atom's internal state carries a per-publish change marker (for example a generation counter), because the registry compares equal values and would otherwise suppress invalidation for a repeated `Publish` of the same **Manuscript**.
- `Publish` always starts a fresh performance from `preview`, including when the same **Manuscript** is published while a performance is active. `Clear` interrupts the running stream and returns to `preview`.
- The derived playback atom keeps resetting itself to `preview` before the fresh stream starts, so any input change — clear or publish — resets before rendering.

### React binding and UI

- A thin hook in the Typewriter feature's hooks folder takes the **Manuscript** text, sends one `Publish` on mount and on a **Manuscript** change, sends one `Clear` on unmount, and returns playback only.
- The hook uses a layout effect so the **Manuscript** input is published before paint; the reset and interruption semantics belong to the publish path, so no pre-clear is sent on a **Manuscript** change.
- The animated **Typewriter** passes its **Manuscript** prop to the hook, derives **Paragraph**s from the same prop for rendering, and keeps the mounted-only SSR gate and phase switch unchanged.
- The hook is not mounted or tested in isolation; it is a thin React binding over the replay state seam.

### Behavior and records

- No animation timing, wave behavior, typo simulation, **Paragraph** split, phase sequence, caret, layout, accessibility, SSR markup, or modal behavior changes.
- ADR-0012 receives a dated in-place amendment recording: replay lifecycle ownership in the Typewriter state module, the registry-local playback atom decoupled from the shared client runtime and registry identity, the resolved playback value and `Publish`/`Clear` command contract including duplicate-publish restart, the single-publish hook sequence, and the fresh-registry test seam.
- The `typewriter-manuscript-input` spec's testing decision receives a dated superseding note; its other decisions stay as recorded.
- ADR-0013 and `GLOSSARY.md` are unchanged.
- No new dependency, translated copy, schema, route, runtime configuration, registry TTL, or **Surface** output is introduced. Edited and new code follows ADR-0008.

## Testing Decisions

- **What makes a good test:** assert observable behavior at the replay atom's interface — resolved playback state, replay from `preview`, interruption, and independence from registry timing — without pinning internal atom names, generation representation, or hook mounting.
- **Primary new seam — Typewriter replay state seam:** drive the public writable replay atom through a fresh `AtomRegistry` without mounting React, using fake timers to advance past the opening hold. Cover: initial preview with no input; publish starting from preview and advancing into playback; clear interrupting and returning to preview; reopen replaying from preview with no leftover text; a **Manuscript** change restarting from preview and interrupting the previous stream; a duplicate publish of the same **Manuscript** restarting from preview; a short idle TTL not causing continuation or leftover state; independent state across two fresh registries; and the playback atom working without the shared client runtime. The Effect live clock uses global timers, so fake timers control the stream's sleeps.
- **Existing domain regression seam:** the Typewriter domain playback-stream tests, planning tests, and helper tests stay unchanged and green.
- **Existing SSR and route-surface seam:** surface tests keep their complete plain **Manuscript**, zero-atom-read, and static/animated rendering assertions with no changes.
- **No new harness:** no hook-mount, React component, browser, or middleware test infrastructure is introduced; the hook stays a thin binding over the state seam.
- **Verification:** typecheck, lint, and the full test suite must be green after every slice.

## Out of Scope

- Changing the wave algorithm, **Paragraph** splitting, typo simulation, typing budget, stagger, finish hold, preview hold, caret lead-in, or any animation timing value.
- Changing playback phases, rendering, caret behavior, inverted-sizer markup, accessibility attributes, or modal open/close behavior.
- Changing the domain playback stream interface or the pure domain builders.
- Keeping or adding a public input atom or derived playback atom export, or introducing `Atom.family`, per-instance atoms, or a factory.
- Introducing a service layer, new feature folder, file rename, new dependency, runtime configuration, or changes to the shared atom registry provider or client runtime.
- Adding a React mount, component, browser, or middleware test harness.
- Amending ADR-0013 or `GLOSSARY.md`, or revisiting other architecture candidates such as the unavailable fallback, route facts, Embla rail, or view-transition contract.

## Further Notes

- This spec comes from the architecture review candidate "Give the Typewriter replay lifecycle a testable seam", refined through grilling rounds that settled ownership, registry decoupling, the command atom, placement, tests, records, resolved playback, duplicate-publish semantics, hook command sequence, and the ADR amendment.
- The work is primarily a testability deepening, but it also improves production locality and dependencies: the UI stops coordinating atom writes, the replay rule lives in one module, and the **Typewriter** no longer provisions the shared client runtime or shares the singleton registry's identity for its playback.
- The deliberate trade-off is keeping the hook as a thin React binding and adding one public command atom while retiring the previous two exports; the UI surface gets smaller and the test seam gets real.
- The previous `typewriter-manuscript-input` spec's testing decision declined a registry replay test on purpose; this spec supersedes only that testing decision.
- The existing unavailable **Page head** trigger and other architecture candidates remain untouched.
