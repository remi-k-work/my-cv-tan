# 02: Give Typewriter and Manuscript an explicit Manuscript input

Part of the [typewriter-manuscript-input spec](../spec.md).

**What to build:** Both the static **Manuscript** surface and the animated **Typewriter** take the **Manuscript** text as their explicit input and own the **Paragraph** split internally, so preview, caret lead-in, wave performance, and settle all derive from one split. The Experience detail page and modal pass the description text directly instead of pre-splitting paragraphs. **Typewriter** publishes its **Manuscript** into a Typewriter-owned explicit input atom and clears that input on unmount; playback state derives from that atom instead of reading the modals feature's selected-Experience atom. Preview, lead-in, wave, and settle behavior stay unchanged, SSR and hydration still render the plain complete **Manuscript**, and no Typewriter atom is read on the server.

**Blocked by:** 01 (move paragraph presentation classes out of the Typewriter domain)

**Status:** implemented

- [x] Static **Manuscript** and **Typewriter** accept the **Manuscript** text and split it into **Paragraphs** inside the Typewriter module; no caller pre-splits paragraphs.
- [x] The Experience detail page and modal pass the description text directly.
- [x] **Typewriter** publishes its **Manuscript** into a Typewriter-owned explicit input atom and clears it on unmount; the Typewriter module no longer imports or reads the modals feature's selected-Experience atom.
- [x] Playback derives from the explicit input atom, and preview, caret lead-in, wave performance, and settle behavior remain unchanged.
- [x] Existing SSR and static surface tests are updated for the new props and still assert the complete plain **Manuscript** appears once with no Typewriter atom nodes read on the server.
- [x] Existing wave, planning, and helper tests pass unchanged; typecheck, lint, and tests are green.

## Comments

- Implementation on 2026-12-31: added `typewriterInputAtom` in `src/features/typewriter/state/typewriter.ts` and made `typewriterAtom` derive from it; `Manuscript` and `Typewriter` now take the `manuscript` text and split it through `manuscriptParagraphs`, with shared `ManuscriptParagraphs` rendering; the mounted Typewriter publishes its input and clears it on unmount, keying the mounted phase by the manuscript so prop changes restart at preview. The Experience detail page and modal pass `experience.txt` directly and the modal drops its keyed remount. Added static/SSR explicit-input surface tests asserting one plain Manuscript and zero Typewriter atom nodes on the server. Verified `npm run type-check`, `npm run lint`, and `npm test` (58 files, 270 tests). Review fix: the mounted Typewriter now splits its own `manuscript` prop once instead of receiving a redundant `paragraphs` prop, while the pre-mount SSR path renders the static `Manuscript` surface.
