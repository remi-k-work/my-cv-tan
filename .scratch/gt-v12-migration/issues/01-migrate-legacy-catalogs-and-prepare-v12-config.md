# 01: Migrate legacy catalogs and prepare the v12 GT config

**What to build:** The General Translation v12 CLI accepts this project's configuration, and the committed English and Polish catalogs are migrated locally from the v11 string-hash format to v12 message-tree entries. Every existing translation, especially the three templated messages and the home location, is verified to carry over before any source call site changes.

**Blocked by:** None (can start immediately).

**Status:** implemented

- [x] The obsolete v11 parsing flag is removed from the GT configuration while the default locale, supported locales, and catalog output pattern remain intact.
- [x] `gt migrate --local` runs before any source call-site edits, converting the committed English and Polish catalogs to v12 message-tree format.
- [x] The old-to-new hash mapping is verified entry by entry for all 103 legacy entries, not merely by a temporary key count.
- [x] Every existing Polish translation is carried forward with no silent English fallback replacement.
- [x] The three legacy templated messages keep their existing placeholder names (`role`, `company`, `title`) and Polish translations one-to-one: `{role} at {company}` / `{role} w {company}`, `Portfolio project: {role}` / `Projekt osobisty: {role}`, and `Screenshot of {title}` / `Zrzut ekranu przedstawiający {title}`.
- [x] The home-location translation carries forward as `Rzeszów, Poland` / `Rzeszów, Polska`.
- [x] No source code, tests, or documentation outside the GT configuration and migrated catalogs are changed in this ticket.

## Comments

- Implementation on 2026-12-19 (commit `0f0d365`): `gt migrate --local` seeded 51 of 103 entries with zero mismatches; the remaining 52 (including the three templated messages and home location) were mapped canonically with `hashSource({ dataFormat: "MESSAGE_TREE" })` because their source call sites are not v12-extractable until later tickets. All 103 entries were verified entry by entry against the legacy catalogs; `gt validate` passes, while type-check and the full test suite remain red only on the v11 APIs and dictionary schema scheduled for tickets 02-06.
- Code review on 2026-12-19 (fixed point `0ca5699`): Standards axis clean; Spec axis clean, noting the justified canonical mapping for the 52 entries not seeded by the CLI.
