# Typewriter explicit Manuscript input

Status: ready-for-agent
Date: 2026-12-31

## Problem Statement

The **Typewriter** presents itself as taking the **Paragraph** array to animate, but its animated stream actually reads the modals feature's selected-**Experience** atom and splits that **Experience**'s **Manuscript** again on its own. The modal already computed the same split from the same **Experience**, so preview, caret lead-in, wave performance, and settle derive from two independent sources that agree only by coincidence. The **Typewriter** interface hides an input the caller must satisfy, and the feature now has a cross-feature read from the typewriter state into the modals feature.

From the site owner's perspective, the visitor-facing animation works, but the playback contract is split across the domain stream, a module-scope atom coupled to another feature, and React phase state with timers in the UI. The opening phase, atom, replay guarantee, and reopening behavior have no seam where they can be exercised without mounting the component, and the Typewriter domain constants also carry Tailwind presentation classes and a UI class-merging import.

## Solution

Give the **Typewriter** and the static **Manuscript** surface one explicit input: the **Manuscript** text. The Typewriter module owns the **Paragraph** split for both surfaces, so preview, caret lead-in, wave performance, settle, and static rendering all derive from one split. The **Typewriter** publishes its **Manuscript** into a Typewriter-owned explicit input atom and clears it on unmount; it no longer imports or reads the modals feature's selection atom. A **Manuscript** prop change while mounted restarts playback from `preview`, so the modal no longer needs a keyed remount.

The full playback sequence becomes a Typewriter domain stream emitting one combined playback state with explicit `preview`, `blinking`, `typing`, and `settled` phases and **Paragraph** snapshots during typing. The module-scope derived playback atom becomes a thin adapter over the explicit input atom, and the UI renders playback state while keeping only the mounted-only SSR gate. The Tailwind paragraph presentation classes move out of the Typewriter domain into the UI layer as a small prefactor.

The SSR-first contract, modal-only animation, no hidden text, no reduced-motion handling, deterministic replay on reopen, and the wave performance in ADR-0013 stay unchanged. ADR-0012 is amended in place to remove the accepted cross-feature read and record the explicit input, Typewriter-owned input atom, domain playback stream, and phase-owning playback state.

## User Stories

1. As a future maintainer, I want the **Typewriter** to take the **Manuscript** text as its explicit input, so that the interface names the real content it animates.
2. As a future maintainer, I want the **Typewriter** module to own the **Paragraph** split internally, so that preview, caret lead-in, wave performance, settle, and static rendering derive from one split.
3. As a future maintainer, I want the static **Manuscript** surface to take the **Manuscript** text too, so that the Experience detail page and modal pass description text directly instead of pre-splitting paragraphs.
4. As a future maintainer, I want the **Typewriter** to publish its **Manuscript** into a Typewriter-owned explicit input atom and clear it on unmount, so that playback state depends on an explicit input rather than another feature's selection.
5. As a future maintainer, I want the Typewriter module to stop importing or reading the modals feature's selected-**Experience** atom, so that the cross-feature read is removed.
6. As a visitor opening the **Experience** modal, I want the preview, caret lead-in, wave performance, and settle to use the exact same **Manuscript** split, so that the animation cannot drift between phases.
7. As a visitor opening the modal again, I want playback to replay deterministically from the start, so that reopening never shows leftover text from a previous performance.
8. As a future maintainer, I want clearing the explicit input on unmount to invalidate the derived playback atom and interrupt any running fiber, so that deterministic replay does not depend on registry idle timing.
9. As a future maintainer, I want changing the **Manuscript** prop while a Typewriter stays mounted to restart playback from `preview`, so that the interface is self-contained.
10. As a future maintainer, I want the Experience modal to drop its keyed remount for selection changes, so that replay ownership sits in the Typewriter module instead of the caller.
11. As a future maintainer, I want one module-scope derived playback atom with no `Atom.family` and no per-instance atom, so that the repository's atom idiom and stable references are preserved.
12. As a future maintainer, I want the full playback sequence — preview hold, caret lead-in, wave performance, settle — to be a Typewriter domain stream, so that phase order and timing live in one testable module.
13. As a future maintainer, I want the playback stream to preserve the existing opening timing, including the 800 ms preview hold and 200 ms caret lead-in, so that visitors see the accepted performance unchanged.
14. As a future maintainer, I want one combined playback state value carrying the phase and, during typing, the **Paragraph** snapshots, so that the UI has a single value to render and tests can assert the phase sequence.
15. As a future maintainer, I want explicit `preview`, `blinking`, `typing`, and `settled` phases, so that the return to plain **Manuscript** markup is deterministic rather than inferred from stream completion.
16. As a future maintainer, I want the UI to render playback state instead of owning React phase state and phase timers, so that the component keeps only rendering and the mounted-only SSR gate.
17. As a search crawler or AI fetcher, I want every server-rendered **Surface** to keep publishing the complete plain **Manuscript** once, with no hidden duplicate or mid-animation prefix, so that SEO/GEO behavior is unchanged.
18. As a visitor, I want SSR and hydration to render the plain **Manuscript** without reading the Typewriter atom on the server, so that no hydration mismatch or SSR atom node occurs.
19. As a future maintainer, I want the UI to keep the mounted-only SSR gate, so that the animation stays modal-only and client-only as ADR-0012 requires.
20. As a visitor, I want the wave performance across **Paragraphs** to stay unchanged, so that the signature effect keeps the behavior accepted in ADR-0013.
21. As a visitor with an empty or whitespace-only **Manuscript**, I want no **Paragraphs** and no cursor to render, so that empty content stays clean on every surface.
22. As a future maintainer, I want the domain playback stream to settle cleanly for an empty or whitespace-only **Manuscript**, so that the playback contract is total.
23. As a future maintainer, I want the Tailwind paragraph-class constants and their class-merging import moved out of the Typewriter domain constants into the UI layer, so that the domain module stays free of UI concerns.
24. As a future maintainer, I want static **Manuscript** and animated **Typewriter** to keep identical paragraph classes and geometry after the prefactor, so that the visual contract does not change.
25. As a reviewer, I want new `TestClock` domain playback-stream tests to assert phase order and durations, the first typed frame, settle, and empty or whitespace-only **Manuscript** behavior, so that the timing contract is pinned without mounting React.
26. As a reviewer, I want existing wave, planning, and helper tests to stay unchanged and green, so that the refactor proves behavior preservation at the existing domain seams.
27. As a reviewer, I want existing SSR and static surface tests updated for the new props while keeping their plain **Manuscript** and zero-atom-node assertions, so that the SSR-first contract stays covered.
28. As a future maintainer, I want no new client-mount test infrastructure or registry/runtime replay test pattern introduced, so that the state atom stays a thin adapter tested through the domain stream and existing surface seams.
29. As a reviewer, I want ADR-0012 amended in place with a dated amendment recording the explicit input, input atom, domain playback stream, and phase-owning playback state, so that the decision history stays in one document.
30. As a reviewer, I want ADR-0013 and the glossary left unchanged, so that the wave behavior and the existing **Manuscript**, **Paragraph**, and **Typewriter** definitions remain the source of truth.
31. As a future maintainer, I want the prefactor of moving UI presentation classes out of the domain to land first, so that the domain stays UI-free before the input and playback changes build on it.
32. As a future maintainer, I want the explicit **Manuscript** input to land before the domain playback ownership, so that the playback stream adapts an already-explicit input rather than another feature's selection.
33. As a site owner, I want no visitor-visible content, URL, schema, or animation timing change, so that the refactor is invisible to visitors and crawlers.
34. As a future maintainer, I want no new dependency, runtime boundary, or shared context tag introduced, so that the refactor stays inside the existing Typewriter and Experience modules.

## Implementation Decisions

### Decision record and vocabulary

- ADR-0012 is amended in place with a dated amendment (`Amended: 2026-12-31`) that replaces the accepted cross-feature read with the explicit **Manuscript** input, the Typewriter-owned input atom, the domain playback stream, and the phase-owning playback state.
- ADR-0013's wave performance and SSR-first, modal-only, no-hidden-text, no-reduced-motion, and deterministic-replay constraints remain unchanged.
- `GLOSSARY.md` is unchanged: **Manuscript**, **Paragraph**, and **Typewriter** already describe the concepts; no new term is introduced.

### Explicit input and Paragraph split

- Both the static **Manuscript** surface and the animated **Typewriter** take the **Manuscript** text as their explicit input and own the **Paragraph** split inside the Typewriter module.
- The Experience detail page and modal pass the description text directly instead of pre-splitting paragraphs.
- Preview, caret lead-in, wave performance, settle, and static rendering all derive from that one split.
- The Typewriter module no longer imports or reads the modals feature's selected-**Experience** atom.

### Explicit input atom and replay

- A Typewriter-owned explicit input atom holds the current **Manuscript** input, published by the **Typewriter** interface from its **Manuscript** prop and cleared on unmount.
- The module-scope derived playback atom reads that explicit input atom; with no input it produces no playback.
- Clearing the explicit input on unmount invalidates the derived playback atom, interrupts any running stream fiber, and guarantees fresh deterministic replay on reopen independent of registry idle timing.
- A **Manuscript** prop change while the Typewriter stays mounted updates the explicit input and restarts playback from `preview`; the Experience modal no longer needs a keyed remount for selection changes.
- One module-scope derived playback atom remains; no `Atom.family` and no per-instance atom or factory is introduced.

### Playback sequence and state

- The full playback sequence — 800 ms preview hold, 200 ms caret lead-in, wave performance, settle — is a Typewriter domain stream builder.
- One combined playback state carries the phase and, during `typing`, the **Paragraph** snapshots. The phases are explicit: `preview`, `blinking`, `typing`, and `settled`.
- `settled` is an explicit phase rather than being inferred from stream completion, so returning to plain **Manuscript** markup is deterministic.
- An empty or whitespace-only **Manuscript** renders no **Paragraphs** and no cursor, and the playback stream settles cleanly.
- The state atom is a thin adapter from the explicit input atom to the domain playback stream.

### UI and SSR

- The UI renders playback state instead of owning React phase state and phase timers; the mounted-only SSR gate stays in the UI.
- SSR and hydration render the plain complete **Manuscript** once without reading the Typewriter atom on the server.
- The inverted-sizer animated **Paragraph** rendering, caret behavior, wave performance, and settle-to-plain-markup behavior are preserved.

### Domain/UI prefactor

- The Tailwind paragraph-class constants and their class-merging import move out of the Typewriter domain constants into the Typewriter UI layer, keeping the domain free of UI concerns.
- Static **Manuscript** and animated **Typewriter** keep identical paragraph classes and geometry.

### Sequencing

- Ticket 01: move paragraph presentation classes out of the Typewriter domain.
- Ticket 02: give **Typewriter** and **Manuscript** an explicit **Manuscript** input and remove the cross-feature read.
- Ticket 03: own the full playback sequence and phases in the Typewriter module.
- The chain is linear: 01 blocks 02, and 02 blocks 03.

## Testing Decisions

- **Good test:** assert external behavior through existing module seams, not implementation details; prefer the highest existing seam and add no new test infrastructure.
- **Primary new seam — domain playback stream:** extend the Typewriter domain stream tests using `TestClock` to assert the full playback sequence: phase order, the 800 ms preview hold and 200 ms caret lead-in durations, first typed frame, settle, and empty or whitespace-only **Manuscript** behavior. Prior art: the existing `TestClock` stream helpers in the Typewriter domain tests.
- **Existing domain regression seams:** wave, planning, and helper tests stay unchanged and green.
- **Existing SSR and static surface seams:** route-surface tests are updated for the new **Manuscript**-text props and keep asserting the complete plain **Manuscript** appears once, the detail surface reads no Typewriter atom nodes, and modal rise/static behavior is unchanged.
- **No new state/client-mount seam:** the module-scope playback atom stays a thin adapter over the explicit input atom; replay on unmount and prop-change restart follow from that adapter and are not covered by new client-mount or registry/runtime test infrastructure.

  **Superseded (2027-01-01):** The decision not to cover registry replay is superseded by the [typewriter-replay-seam spec](../typewriter-replay-seam/spec.md), whose fresh-`AtomRegistry` lifecycle tests drive the replay seam with fake timers without mounting React. The no client-mount/component harness and no private helper export decisions remain as recorded.
- **No private helper exported for testing:** existing test seams remain; the static and animated surface tests continue to use the existing exported surface seams.

## Out of Scope

- Changing the wave algorithm, Paragraph splitting rules, typo simulation, typing budget, stagger, finish hold, or any animation timing values.
- Changing the modal open/close selection state or the slide controls that set it.
- Adding reduced-motion handling, hidden text, cloaking, user-agent sniffing, or animation on server-rendered surfaces.
- Introducing `Atom.family`, per-instance atoms, a new runtime boundary, a new shared context tag, or a new dependency.
- Changing Experience data, schemas, URLs, content, **Surface** outputs, or SEO/GEO behavior.
- Revisiting other architecture candidates such as the Embla rail hooks, page-head caching, or publication memoization.
- Adding a new client-mount test framework or a registry/runtime replay test pattern.

## Further Notes

- This spec came from the architecture review's candidate "Give the Typewriter one explicit Manuscript input", then the grilling rounds that settled the ADR-0012 amendment, the **Manuscript** input unit, Typewriter-owned input atom, domain playback stream, combined phase state, prop-change restart, static **Manuscript** unification, test seams, domain/UI prefactor, and decision record update.
- The ADR-0012 amendment is already applied in the working tree; implementation tickets live under `.scratch/typewriter-manuscript-input/issues/`.
- The Typewriter remains modal-only and client-only; no server-rendered **Surface** reads the Typewriter atom.
- Existing SSR/static surface tests currently assert zero atom nodes on the server; that assertion stays as the guard for the mounted-only SSR gate.
