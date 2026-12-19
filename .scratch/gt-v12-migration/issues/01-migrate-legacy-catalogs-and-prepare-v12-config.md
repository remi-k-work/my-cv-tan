# 01: Migrate legacy catalogs and prepare the v12 GT config

**What to build:** The General Translation v12 CLI accepts this project's configuration, and the committed English and Polish catalogs are migrated locally from the v11 string-hash format to v12 message-tree entries. Every existing translation, especially the three templated messages and the home location, is verified to carry over before any source call site changes.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The obsolete v11 parsing flag is removed from the GT configuration while the default locale, supported locales, and catalog output pattern remain intact.
- [ ] `gt migrate --local` runs before any source call-site edits, converting the committed English and Polish catalogs to v12 message-tree format.
- [ ] The old-to-new hash mapping is verified entry by entry for all 103 legacy entries, not merely by a temporary key count.
- [ ] Every existing Polish translation is carried forward with no silent English fallback replacement.
- [ ] The three legacy templated messages keep their existing placeholder names (`role`, `company`, `title`) and Polish translations one-to-one: `{role} at {company}` / `{role} w {company}`, `Portfolio project: {role}` / `Projekt osobisty: {role}`, and `Screenshot of {title}` / `Zrzut ekranu przedstawiający {title}`.
- [ ] The home-location translation carries forward as `Rzeszów, Poland` / `Rzeszów, Polska`.
- [ ] No source code, tests, or documentation outside the GT configuration and migrated catalogs are changed in this ticket.
