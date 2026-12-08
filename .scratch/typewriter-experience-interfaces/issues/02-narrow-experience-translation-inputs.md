# 02: Narrow Experience headline and image-alt inputs

**What to build:** A maintainer can call `experienceHeadline` and `experienceImageAlt` with only the translation function. The detail page no longer reads `useLocale` for a language the helper discards. Callers that already hold a `Localizer` pass its `translate`, while functions that publish `language` keep requiring `Localizer`. Headlines and alternative text stay identical in every language.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] Both helpers accept `Translate` and no longer require `Localizer`.
- [x] The detail page computes the headline from `useMessages()` alone; no `useLocale` or `preferredLanguageFromLocale` read remains for that purpose.
- [x] Call sites that already hold a `Localizer` pass its `translate`.
- [x] Functions that publish `language` continue to require `Localizer`.
- [x] Existing localization tests pass and pin the same headline and image-alt output.
- [x] No copy changes.
- [x] Type-check, lint, the full test suite, and the production build pass.

## Result

`experienceHeadline` and `experienceImageAlt` now take `Translate`; the detail route builds the headline from `useMessages()` without `useLocale`, and the JSON-LD, document-head, and Twin callers pass `.translate`. Functions that publish `language` or pass it onward keep `Localizer`. Localization tests pass with unchanged copy.
