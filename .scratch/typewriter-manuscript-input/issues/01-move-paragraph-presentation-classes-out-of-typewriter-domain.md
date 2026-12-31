# 01: Move paragraph presentation classes out of the Typewriter domain

Part of the [typewriter-manuscript-input spec](../spec.md).

**What to build:** The Tailwind paragraph-class constants and their class-merging import move out of the Typewriter domain constants into the Typewriter UI layer, so the domain module stays free of UI concerns. The static **Manuscript** and the animated **Typewriter** keep identical paragraph classes, geometry, and rendered behavior; no visitor-visible change and no new seam are introduced.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The Tailwind paragraph-class constants and their class-merging import live in the Typewriter UI layer, not the Typewriter domain.
- [ ] The Typewriter domain constants module no longer imports or references UI class helpers.
- [ ] Static **Manuscript** and animated **Typewriter** render the same paragraph classes and geometry as before.
- [ ] Existing domain and route-surface tests pass unchanged; typecheck, lint, and tests are green.
