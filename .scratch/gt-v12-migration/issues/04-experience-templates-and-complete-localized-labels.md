# 04: Experience templates and complete localized labels

**What to build:** Experience pages, the slider, screenshots, related modals, and the dynamic slug route express their localized copy through v12 tagged templates and stored `msg` messages. Dynamic headlines, image alternative text, and composed accessible labels are translatable as complete messages with typed object holes rather than legacy brace strings or concatenated translated fragments.

**Blocked by:** 02 (can run in parallel with 03 and 05).

**Status:** ready-for-agent

- [ ] `experienceHeadline` builds v12 `msg` templates with `role` and `company` holes for employment and `role` for portfolio projects, preserving the legacy placeholder names and translations.
- [ ] `experienceImageAlt` builds a v12 `msg` template with a `title` hole, preserving the legacy placeholder name and translation.
- [ ] The home location is registered as the literal message `Rzeszów, Poland` while the locality constant remains available for the postal address.
- [ ] Screen-shot link labels are complete tagged templates with `role` and `company` holes for both Live Link and Watch Video variants.
- [ ] The slide-dot accessible name is a complete tagged template with a one-based `number` hole.
- [ ] The slide-header accessible name is a complete tagged template with `role` and `company` holes; the button title remains the standalone More Info tagged message.
- [ ] Existing static domain registrations (site metadata, pages, downloads, page-head/graph copy, and field/validation messages) remain literal registered messages and continue translating through `M`.
- [ ] Experience headings, screenshot/link UI, slider controls, Experience modals, and the dynamic slug route use direct tagged templates or `useMessages` where helper-owned messages are rendered; no literal v11 string-call translation remains in these surfaces.
- [ ] Experience domain/projection tests and cross-surface rendering assertions pass with the new message templates and source/Polish localizers.
- [ ] The four new complete-label source messages are extractable; their Polish composed-label entries are supplied and verified in ticket 06 after catalog reconciliation.
