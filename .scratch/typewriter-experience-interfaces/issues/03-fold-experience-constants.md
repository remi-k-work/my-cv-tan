# 03: Fold single-use Experience constants

**What to build:** The Experience constants module holds only the screenshot dimensions and variants genuinely shared between page facts and UI. Six single-use values live beside their callers: the excerpt suffix and grapheme segmenter, the employment and portfolio headlines, the meta-description length, and the slide excerpt length. The excerpt test pins the visible ellipsis. The GT dictionaries are regenerated with no copy change. The localized Experience asset projection keeps its one-sided uniqueness check and records why the pair check does not cover a lone decoded bundle.

**Blocked by:** 02 — Narrow Experience headline and image-alt inputs.

**Status:** resolved

- [x] The constants module holds only the shared screenshot dimensions, variants, and their derived type.
- [x] The six single-use values are private to their callers.
- [x] The excerpt test asserts the literal ellipsis instead of importing the suffix.
- [x] `npm run gt:generate` is run, the regenerated dictionaries are committed, `npm run gt:check` passes, and no copy changes.
- [x] The localized Experience asset projection keeps its one-sided uniqueness filter and documents why the pair check does not cover a lone decoded bundle.
- [x] The existing one-sided duplicate coverage stays and passes.
- [x] Type-check, lint, `gt:check`, the full test suite, and the production build pass.

## Result

`constants.ts` now holds only the screenshot dimensions, variants, and derived variant type. The six single-use values are private to `helpers.ts`, `page-identity.ts`, and the slider slide. The excerpt test asserts the literal `…`. `gt:generate` produced no dictionary diff because the committed dictionaries already matched; `gt:check` passes. `assets.ts` keeps the per-bundle uniqueness filters with a comment explaining that the pair check only covers the both-decoded case. Type-check, lint, the full suite (43 files / 189 tests), `gt:check`, and the production build pass.
