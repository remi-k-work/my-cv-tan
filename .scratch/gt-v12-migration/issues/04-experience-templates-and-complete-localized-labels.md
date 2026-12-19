# 04: Experience templates and complete localized labels

**What to build:** Experience pages, the slider, screenshots, related modals, and the dynamic slug route express their localized copy through v12 tagged templates and stored `msg` messages. Dynamic headlines, image alternative text, and composed accessible labels are translatable as complete messages with typed object holes rather than legacy brace strings or concatenated translated fragments.

**Blocked by:** 02 (can run in parallel with 03 and 05).

**Status:** implemented

- [x] `experienceHeadline` builds v12 `msg` templates with `role` and `company` holes for employment and `role` for portfolio projects, preserving the legacy placeholder names and translations.
- [x] `experienceImageAlt` builds a v12 `msg` template with a `title` hole, preserving the legacy placeholder name and translation.
- [x] The home location is registered as the literal message `Rzeszów, Poland` while the locality constant remains available for the postal address.
- [x] Screen-shot link labels are complete tagged templates with `role` and `company` holes for both Live Link and Watch Video variants.
- [x] The slide-dot accessible name is a complete tagged template with a one-based `number` hole.
- [x] The slide-header accessible name is a complete tagged template with `role` and `company` holes; the button title remains the standalone More Info tagged message.
- [x] Existing static domain registrations (site metadata, pages, downloads, page-head/graph copy, and field/validation messages) remain literal registered messages and continue translating through `M`.
- [x] Experience headings, screenshot/link UI, slider controls, Experience modals, and the dynamic slug route use direct tagged templates or `useMessages` where helper-owned messages are rendered; no literal v11 string-call translation remains in these surfaces.
- [x] Experience domain/projection tests and cross-surface rendering assertions pass with the new message templates and source/Polish localizers.
- [x] The four new complete-label source messages are extractable; their Polish composed-label entries are supplied and verified in ticket 06 after catalog reconciliation.

## Comments

- Implementation on 2026-12-19: converted Experience headline and screenshot-alt helpers to per-call v12 `msg` tagged templates with typed object holes; changed `HOME_LOCATION` to the literal registered message; converted Experience links/screenshots/slider controls/slide header/skills/modals and the dynamic slug route to direct tagged templates, keeping `useMessages()` for the helper-owned headline. Added domain/projection, graph home-location, and localized Experience surface assertions covering English, Polish legacy copy, and the new complete labels. Verified `gt extract` emits all three legacy templated hashes, the home-location hash, and the four new complete-label hashes with no Experience-surface extraction warnings. Focused suites pass; full repo type-check/lint remain red only on contact/education/captcha surfaces (ticket 05) and dictionary coverage/catalog reconciliation (ticket 06).
- Code review on 2026-12-19 (fixed point `63fc07b`): Standards flagged native kind branching in `experienceHeadline` against ADR-0008 and duplicated GT render setup in the route-surface test; fixed with `Match.discriminatorsExhaustive` and one shared `renderWithGT` helper. Spec axis clean.
