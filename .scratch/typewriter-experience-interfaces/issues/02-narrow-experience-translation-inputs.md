# 02: Narrow Experience headline and image-alt inputs

**What to build:** A maintainer can call `experienceHeadline` and `experienceImageAlt` with only the translation function. The detail page no longer reads `useLocale` for a language the helper discards. Callers that already hold a `Localizer` pass its `translate`, while functions that publish `language` keep requiring `Localizer`. Headlines and alternative text stay identical in every language.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Both helpers accept `Translate` and no longer require `Localizer`.
- [ ] The detail page computes the headline from `useMessages()` alone; no `useLocale` or `preferredLanguageFromLocale` read remains for that purpose.
- [ ] Call sites that already hold a `Localizer` pass its `translate`.
- [ ] Functions that publish `language` continue to require `Localizer`.
- [ ] Existing localization tests pass and pin the same headline and image-alt output.
- [ ] No copy changes.
- [ ] Type-check, lint, the full test suite, and the production build pass.
