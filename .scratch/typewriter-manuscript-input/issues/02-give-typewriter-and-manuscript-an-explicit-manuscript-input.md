# 02: Give Typewriter and Manuscript an explicit Manuscript input

Part of the [typewriter-manuscript-input spec](../spec.md).

**What to build:** Both the static **Manuscript** surface and the animated **Typewriter** take the **Manuscript** text as their explicit input and own the **Paragraph** split internally, so preview, caret lead-in, wave performance, and settle all derive from one split. The Experience detail page and modal pass the description text directly instead of pre-splitting paragraphs. **Typewriter** publishes its **Manuscript** into a Typewriter-owned explicit input atom and clears that input on unmount; playback state derives from that atom instead of reading the modals feature's selected-Experience atom. Preview, lead-in, wave, and settle behavior stay unchanged, SSR and hydration still render the plain complete **Manuscript**, and no Typewriter atom is read on the server.

**Blocked by:** 01 (move paragraph presentation classes out of the Typewriter domain)

**Status:** ready-for-agent

- [ ] Static **Manuscript** and **Typewriter** accept the **Manuscript** text and split it into **Paragraphs** inside the Typewriter module; no caller pre-splits paragraphs.
- [ ] The Experience detail page and modal pass the description text directly.
- [ ] **Typewriter** publishes its **Manuscript** into a Typewriter-owned explicit input atom and clears it on unmount; the Typewriter module no longer imports or reads the modals feature's selected-Experience atom.
- [ ] Playback derives from the explicit input atom, and preview, caret lead-in, wave performance, and settle behavior remain unchanged.
- [ ] Existing SSR and static surface tests are updated for the new props and still assert the complete plain **Manuscript** appears once with no Typewriter atom nodes read on the server.
- [ ] Existing wave, planning, and helper tests pass unchanged; typecheck, lint, and tests are green.
