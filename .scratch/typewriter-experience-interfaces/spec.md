# Collapse shallow Typewriter and narrow Experience interfaces

Status: implemented
Date: 2026-12-08
Scope: Candidate 5 of the 2026-12-08 architecture review. Replace the stateless `Typewriter` service with a direct stream function, narrow `experienceHeadline` and `experienceImageAlt` to `Translate`, fold single-use Experience constants into their callers, and preserve the one-sided uniqueness check in `assets.ts`.

## Problem Statement

The `Typewriter` module is a stateless `Context.Service`. It exposes a two-step `plan` / `run` interface, is constructed with `Layer.succeed`, and has exactly one production caller: the `typewriterAtom` family. The service adds a runtime layer, a service lookup, and a two-step contract to what is otherwise a pure planning function plus a stream interpreter. It has no state, no I/O boundary, and no alternate implementation, so the interface is wider than the implementation it hides.

The Experience domain has two helpers with a false dependency. `experienceHeadline` and `experienceImageAlt` only read `localizer.translate`, but they require a full `Localizer`, which also carries `language`. The detail route therefore calls `useLocale()` and `preferredLanguageFromLocale()` only to build a `Localizer` whose language the helper never reads. The dependency is not merely noisy: it tells future readers that these functions depend on the resolved language, which they do not.

`experience/domain/constants.ts` hoists six single-use values away from their only callers: `EXCERPT_SUFFIX`, `GRAPHEME_SEGMENTER`, `EMPLOYMENT_HEADLINE`, `PORTFOLIO_HEADLINE`, `META_DESCRIPTION_LENGTH`, and `SLIDE_EXCERPT_LENGTH`. ADR-0004 says a constants module earns its place only by holding constants genuinely shared within the feature. The screenshot constants are genuinely shared between page facts and UI dimensions; the other six are not.

The review also claims the `hasUniqueSlugs` pass in `assets.ts` is redundant. That claim is conditional. `haveSameExperienceSlugs` checks uniqueness only when both language bundles decoded. When only one bundle decoded, the `Option.filter(..., hasUniqueSlugs)` call is the only validation; removing it would publish duplicate slugs. The existing `assets.test.ts` explicitly covers that case. The behavior must not change.

Candidate 6 (UI module consolidation, shared tilt ownership, modal headline alignment) is speculative and out of scope. This change stays on the Typewriter and Experience seams.

## Solution

Move the Typewriter playback code into `src/features/typewriter/domain/stream.ts`. The module keeps `expandOp` private, exports `run` for frame-level tests, and exports `typewriterStream(fullText)`, which composes `planScript` with `run` into the one production-facing stream. Delete `services/typewriter.ts` and its test file moves to `domain/__tests__/stream.test.ts`. `RuntimeClient` drops the stateless `Typewriter.layer`; the atom becomes `RuntimeAtom.atom(typewriterStream(fullText), { initialValue: fullText })`.

Narrow `experienceHeadline` and `experienceImageAlt` to take `Translate` instead of `Localizer`. Functions that genuinely need `language` (`experiencePageReference`, `experiencePageIdentity`, `experienceListing`) keep `Localizer`. The detail route drops `useLocale()` and `preferredLanguageFromLocale()` and passes `useMessages()` directly; the other callers pass `localizer.translate`.

Move the six single-use Experience constants to their callers: `EXCERPT_SUFFIX`, `GRAPHEME_SEGMENTER`, `EMPLOYMENT_HEADLINE`, and `PORTFOLIO_HEADLINE` into `helpers.ts`; `META_DESCRIPTION_LENGTH` into `page-identity.ts`; `SLIDE_EXCERPT_LENGTH` into the slider slide. Keep `SCREENSHOT_WIDTH`, `SCREENSHOT_HEIGHT`, `EXPERIENCE_SCREENSHOT_VARIANTS`, and the derived `ExperienceScreenshotVariant` type in `constants.ts`. The excerpt test asserts the literal `…` instead of importing the suffix. Because the two headline `msg()` constants move files, run `npm run gt:generate` and commit the regenerated `src/_gt/*.json`; `gt` resolves copy by hash, so the copy is unchanged and only scan order moves.

Leave `localizedExperienceAsset` behavior unchanged. Add a short comment above the per-bundle uniqueness filters explaining that the pair check only applies when both bundles decoded; a lone bundle still needs its own uniqueness check. This records the reason in the code where the review claimed redundancy, without splitting a 15-line policy into two branches for a micro-optimization.

No glossary or ADR change is needed. The relevant decisions are local, reversible, and already covered by ADR-0003 (services own state, I/O, and runtime boundaries; pure planning and playback do not) and ADR-0004 (constants locality; Effect where a value is composed). The architecture-review HTML remains a dated snapshot and is not updated.

## User Stories

1. As a maintainer, I want the typewriter animation to have one production-facing stream function, so callers do not cross a stateless two-step service.

2. As a maintainer, I want `RuntimeClient` to stop listing a layer for a pure animation, so the runtime layer only names real boundaries.

3. As a maintainer, I want the typewriter atom to consume the stream directly, so the state module expresses the animation instead of a service lookup.

4. As a test author, I want the frame interpreter available directly to tests, so delete-from-empty and astral-character cases stay covered without a service.

5. As a test author, I want one composed `typewriterStream` test, so the new production seam is exercised end to end.

6. As a visitor, I want the typewriter frames, timing, typo behavior, cursor, and SSR fallback unchanged.

7. As a maintainer, I want `experienceHeadline` to ask only for translation, so the detail page does not read a language it discards.

8. As a maintainer, I want `experienceImageAlt` to ask only for translation, so the social-card, JSON-LD, and Twin callers pass exactly what it uses.

9. As a maintainer, I want functions that need `language` to keep `Localizer`, so the narrowing does not erase a real dependency.

10. As a visitor, I want headlines and image alternative text to remain identical in every language.

11. As a maintainer, I want single-use constants beside their only caller, so `constants.ts` only holds values that are genuinely shared.

12. As a maintainer, I want the screenshot dimensions and variants to stay shared, so page facts and UI attributes cannot drift.

13. As a test author, I want the excerpt test to assert the visible ellipsis, so it pins the published output rather than restating an implementation constant.

14. As a maintainer, I want the GT dictionaries regenerated after the `msg()` move, so `gt:check` stays green and copy stays unchanged.

15. As a reviewer, I want the one-sided bundle uniqueness behavior preserved, so duplicate slugs are never published when the other language bundle is missing.

16. As a future reviewer, I want the reason the `assets.ts` filter stays recorded, so the "redundant pass" note does not cause a regression.

17. As a future architect, I want no new service, layer, adapter, or test-only dependency, so this is a collapse rather than a new abstraction.

18. As a reviewer, I want candidate 6 deferred, so this change stays focused on the Typewriter and Experience seams.

19. As a reviewer, I want no glossary or ADR change, so the documentation stays proportional to a local, reversible refactor.

## Implementation Decisions

- `src/features/typewriter/domain/stream.ts` owns `expandOp`, `run`, and `typewriterStream`. `expandOp` stays private. `run` is exported for frame-level tests and is composed by `typewriterStream` in production. `typewriterStream(fullText)` returns `Stream.unwrap(Effect.map(planScript(fullText), run))`.

- `src/features/typewriter/services/typewriter.ts` is deleted. The service tests move to `src/features/typewriter/domain/__tests__/stream.test.ts`; `planning.test.ts` stays where it is.

- `src/features/typewriter/state/typewriter.ts` imports `typewriterStream` from the domain module and builds the family atom with `RuntimeAtom.atom(typewriterStream(fullText), { initialValue: fullText })`. The comment says "from the typewriter stream", not "from the typewriter service".

- `src/lib/runtime-client.ts` removes the `Typewriter` import and the `Typewriter.layer` entry from `MainLayer`. No other runtime layer changes.

- `experienceHeadline` takes `Translate` and calls it directly. `EMPLOYMENT_HEADLINE` and `PORTFOLIO_HEADLINE` move beside it into `helpers.ts` as module-scope `msg()` constants.

- `experienceImageAlt` takes `Translate` and calls it directly. `experiencePageReference` calls `experienceHeadline(experience, localizer.translate)`. `experiencePageIdentity` and `experienceListing` keep their `Localizer` parameters because they publish `language` or pass it to `experiencePageReference`.

- `src/routes/{-$slug}.tsx` removes `useLocale` and `preferredLanguageFromLocale`; `ExperienceDetailPage` passes `m` from `useMessages()` to `experienceHeadline`.

- `src/features/jsonld/domain/page-graphs.ts`, `src/features/document-head/domain/page-heads.ts`, and `src/features/twins/domain/experience.ts` pass `localizer.translate` (or `input.translate`) to `experienceImageAlt`.

- `experience/domain/constants.ts` keeps only `SCREENSHOT_WIDTH`, `SCREENSHOT_HEIGHT`, `EXPERIENCE_SCREENSHOT_VARIANTS`, and `ExperienceScreenshotVariant`. It no longer imports `msg`.

- `EXCERPT_SUFFIX`, `GRAPHEME_SEGMENTER`, `EMPLOYMENT_HEADLINE`, and `PORTFOLIO_HEADLINE` become private constants in `helpers.ts`. `META_DESCRIPTION_LENGTH` becomes a private constant in `page-identity.ts`. `SLIDE_EXCERPT_LENGTH` becomes a private constant in the slider slide component.

- `helpers.test.ts` asserts the literal `…` and no longer imports `EXCERPT_SUFFIX`. The screenshot dimension assertions in `page-identity.test.ts` keep importing the shared constants.

- `localizedExperienceAsset` keeps its current structure and behavior. A concise comment above the filters explains the one-sided case.

- `npm run gt:generate` is run after moving the `msg()` constants, and the regenerated `src/_gt/*.json` files are committed. The copy does not change; only scan order does.

- No new service, layer, adapter, registry, or test-only injection point is introduced. `domain/stream.ts` is a move of existing playback code, not a new boundary.

- No glossary term and no ADR are added. The architecture-review HTML is not updated.

## Testing Decisions

A good test asserts externally visible behavior through the same seam callers cross. It does not assert private storage, internal helper composition, call counts, or framework-owned response construction.

### Typewriter coverage

- Move the five existing frame tests to `domain/__tests__/stream.test.ts`. `collectFrames` calls the exported `run` directly instead of yielding `Typewriter` from a service, and the tests no longer provide `Typewriter.layer`.

- Keep the delete-from-empty, astral-character, per-character, and pause frame assertions unchanged. They are the reason `run` remains exported.

- Convert the "always finishes on the exact full text" test to call `typewriterStream("hello world")`. This is the only composed-seam test and proves the production function produces a terminal frame equal to the full text.

- Keep `planning.test.ts` unchanged. It already covers `planTypo` and `planScript` with deterministic seeds and an injected typo function.

### Experience coverage

- Existing localization tests already pin `experiencePageIdentity`, `experiencePageReference`, `experienceHeadline`, and `experienceImageAlt` output. Update their call sites to pass `.translate` or `testTranslate(language)`; do not add duplicate copy assertions.

- The detail route has no component test. Type-checking proves the dropped `useLocale` / `preferredLanguageFromLocale` read is no longer required.

- The excerpt test asserts the literal `…`; the page-identity dimension test keeps the shared screenshot constants.

- `assets.test.ts` stays unchanged. It already covers the one-sided duplicate case that makes the `hasUniqueSlugs` filter load-bearing; no new assets test is needed for a no-behavior-change decision.

### Verification plan

- Run the typewriter domain suites, the Experience domain suites, the data assets suite, and the machine-readable-identity, document-head, twins, jsonld, and route-surface suites.
- Run the full test suite.
- Run `npm run type-check`, `npm run lint`, `npm run gt:check`, and the production build.
- Confirm the `Typewriter` service import and layer entry are gone from `src/lib/runtime-client.ts` and that no production module imports the deleted service path.
- Confirm `npm run gt:generate` leaves no uncommitted dictionary changes after the constants move.

## Out of Scope

- Candidate 6: parameterizing `SlideButton`, aligning `ExperienceDetailsModal` with the detail-page headline, and promoting `useTilt` plus its glare surface into `src/ui/`.
- Changing animation timing, typo probability, pause jitter, frame order, cursor behavior, or SSR fallback.
- Changing headline copy, image alternative text, or localized output.
- Changing screenshot dimensions, variants, or image paths.
- Changing `localizedExperienceAsset` publication behavior or removing the one-sided uniqueness check.
- Adding a new service, layer, adapter, registry, or test-only injection point.
- Updating the architecture-review HTML, adding a glossary term, or recording an ADR.

## Further Notes

- The review's `hasUniqueSlugs` claim is conditional, not wrong for the both-present path. `haveSameExperienceSlugs` runs only when both options are `Some`; when one is `None`, `Option.zipWith` yields `None`, so the disagreement check cannot fire and the per-bundle filter is the only validation. The comment and the existing test record this.

- `run` is exported for tests, not for production. Production callers use `typewriterStream`. If the export later attracts production callers, that is a signal to revisit the seam rather than add another service.

- The narrowing also removes a future obstacle for candidate 6: a modal headline would need only `Translate`, not a `useLocale` read it would discard.

- `gt:generate` is required because moving the two `msg()` headline constants changes GT's source scan order, not the copy. The conventions document calls this out explicitly.

- A clean implementation can land as three commits: the Typewriter collapse, the Experience signature narrowing, and the constants folding plus regenerated dictionaries. The commit split is a review convenience, not a behavioral boundary.
