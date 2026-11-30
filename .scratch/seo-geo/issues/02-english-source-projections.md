# 02 — Make the English-only boundary structural

Status: resolved
Type: task
Finding: F1 (Q8)

## Work

Add source-language projections that use `translateSource` instead of
`translateFor`:

- `src/domain/pages.ts`: export `staticPageSource(pagePath)`; keep
  `staticPageCopy(path, language)` for HTML.
- `src/features/experience/domain/helpers.ts`: export
  `experienceHeadlineSource(experience)`; keep the localized
  `experienceHeadline(experience, language)`.
- `src/features/experience/domain/seo.ts`: export
  `experienceImageAltSource(title)`, `experienceSourceIdentity(experience)` and
  `experienceSourceSeo(experience)`; keep the localized versions for HTML.

Switch the machine features:

- `src/features/markdown/domain/twins.ts` → `staticPageSource`,
  `experienceImageAltSource`.
- `src/features/markdown/domain/catalogue.ts` → `experienceSourceIdentity`/
  `experienceSourceSeo`.
- `src/features/markdown/services/markdown.ts` → `experienceSourceSeo`.
- `src/features/discovery/domain/sitemap.ts` → `staticPageSource`,
  `experienceSourceIdentity`.

Strengthen `src/features/__tests__/localization-enforcement.test.ts`: keep the
lexical scan, and add a behavioural test that primes Polish, builds the home twin,
the detail twin, `llms.txt` and `sitemap.xml` from a portfolio sample, and asserts
each contains the English headline and never the Polish headline. Use
`staticPageSource` in the existing static-twin check.

## Acceptance

- Machine output is byte-identical to the pre-change output.
- The new test fails if a machine builder is switched back to a localized
  projection.
- No boundary change: machine documents stay English-only.

## Comments

Applied. The new behavioural test builds the home twin, the detail twin, `llms.txt`
and `sitemap.xml` from a portfolio sample while Polish is primed, and requires the
English headline while forbidding the Polish one.
