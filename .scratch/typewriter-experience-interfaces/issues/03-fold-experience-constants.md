# 03: Fold single-use Experience constants

**What to build:** The Experience constants module holds only the screenshot dimensions and variants genuinely shared between page facts and UI. Six single-use values live beside their callers: the excerpt suffix and grapheme segmenter, the employment and portfolio headlines, the meta-description length, and the slide excerpt length. The excerpt test pins the visible ellipsis. The GT dictionaries are regenerated with no copy change. The localized Experience asset projection keeps its one-sided uniqueness check and records why the pair check does not cover a lone decoded bundle.

**Blocked by:** 02 — Narrow Experience headline and image-alt inputs.

**Status:** ready-for-agent

- [ ] The constants module holds only the shared screenshot dimensions, variants, and their derived type.
- [ ] The six single-use values are private to their callers.
- [ ] The excerpt test asserts the literal ellipsis instead of importing the suffix.
- [ ] `npm run gt:generate` is run, the regenerated dictionaries are committed, `npm run gt:check` passes, and no copy changes.
- [ ] The localized Experience asset projection keeps its one-sided uniqueness filter and documents why the pair check does not cover a lone decoded bundle.
- [ ] The existing one-sided duplicate coverage stays and passes.
- [ ] Type-check, lint, `gt:check`, the full test suite, and the production build pass.
