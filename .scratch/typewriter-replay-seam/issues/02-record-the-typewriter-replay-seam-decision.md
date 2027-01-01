# 02: Record the Typewriter replay seam decision

Part of the [typewriter-replay-seam spec](../spec.md).

**What to build:** Record the settled replay seam contract in the project's decision records. Amend ADR-0012 in place with a dated amendment covering replay lifecycle ownership in the Typewriter state module, the registry-local playback atom decoupled from the shared client runtime and registry identity, the resolved playback value and `Publish`/`Clear` command contract including duplicate-publish restart, the single-publish hook sequence, and the fresh-registry test seam. Add a dated superseding note to the `typewriter-manuscript-input` spec's testing decision so its earlier decision not to test registry replay no longer contradicts the new tests. Leave ADR-0013 and the glossary unchanged.

**Blocked by:** 01 (Give the Typewriter replay lifecycle a registry-local seam)

**Status:** implemented

- [x] ADR-0012 is amended in place with a dated amendment recording replay lifecycle ownership, the registry-local playback atom, the resolved playback and `Publish`/`Clear` command contract including duplicate-publish restart, the single-publish hook sequence, and the fresh-registry test seam.
- [x] The `typewriter-manuscript-input` spec's testing decision receives a dated superseding note pointing at the new replay seam.
- [x] The `typewriter-manuscript-input` spec's other decisions remain as recorded.
- [x] ADR-0013 and `GLOSSARY.md` are unchanged.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implementation on 2027-01-01: added the dated 2027-01-01 amendment to ADR-0012 and a dated superseding note to the `typewriter-manuscript-input` spec's testing decision; ADR-0013 and `GLOSSARY.md` unchanged. Commit 925b67ef. Verified `npm run type-check`, `npm run lint`, and `npm test` (62 files, 291 tests).
