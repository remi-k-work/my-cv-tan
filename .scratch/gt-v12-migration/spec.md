# Migrate the site to General Translation v12 tagged templates

Status: ready-for-agent
Date: 2026-12-19
Scope: Replace the broken General Translation v11 integration with the official v12 TanStack Start integration, explicit dictionary-backed Localizers, tagged templates for UI copy, and locally migrated message-tree catalogs without changing published content or machine surfaces.

## Problem Statement

The General Translation dependency bump to v12 removed the v11 APIs this site was built on, so the project no longer type-checks or builds. The integration previously initialized GT manually, installed request middleware, wrapped the root document in a manual provider, passed translation snapshots through the root loader, and represented every translation as a v11 string hash. Components also called the translator as a function with string literals, and stored domain copy used legacy `{placeholder}` strings.

The site owner needs the CV site working again on v12 without losing the existing English and Polish copy, the single-URL language negotiation, the explicit-Localizer architecture used by page heads, structured data, and machine documents, or the existing TypeScript/Effect/test boundaries. The migration must avoid GT cloud services and credentials, avoid carrying a v11 compatibility wrapper forward, and make the v12 tagged-template semantics explicit in the codebase.

## Solution

Adopt the official General Translation v12 TanStack Start integration:

- Register the GT TanStack Start Vite plugin and wire its router integration, replacing the removed manual initialization, request middleware, and root provider plumbing.
- Keep the committed English and Polish JSON catalogs as the single copy source. Migrate them locally to v12 message-tree dictionaries with `gt migrate --local`, then reconcile them with `gt generate`.
- Keep the `Localizer` and pure-projection architecture, retyping `Translate` around v12 message rendering (`M`). Resolve explicit localizers from the committed dictionaries, and keep a source-only localizer that bypasses translation lookup for Source projections.
- Use v12 tagged templates directly for immediate UI, loader, head, and component prose. Use stored `msg` messages with `m`/`M` for domain and helper-owned copy, with typed `${{ ... }}` holes where values are interpolated.
- Promote labels that previously concatenated translated fragments into complete tagged-template messages, with Polish values composed from the existing translations.
- Accept the integration's native full-page locale reload and simplify the language changer accordingly.
- Keep tests on the existing seams, adapting them to v12 dictionary and provider APIs and preserving dictionary coverage guarantees.
- Record the architectural decisions in ADR-0010, amend the stale v11 mechanics in ADR-0006, and add the new localization vocabulary to the glossary.

## User Stories

1. As a visitor, I want the CV site to load again after the GT upgrade, so that I can read the home, education, contact, and Experience pages without runtime or build errors.

2. As a visitor, I want all existing English and Polish copy preserved, so that the migration does not silently replace my authored translations with source fallback text.

3. As a visitor, I want the language to remain negotiated on one canonical URL, so that switching between English and Polish does not create duplicate or localized routes.

4. As a visitor, I want the language switcher to set my locale and reload the page cleanly, so that the server, page head, and rendered body all agree on the same language.

5. As a visitor, I want the language switcher label to be correctly translated and accessible, so that the button tells me the language I am switching to.

6. As a visitor, I want the boost/fallback behavior for my locale cookie and browser language to keep working, so that returning visitors retain their chosen language and unsupported browsers receive English.

7. As a visitor, I want the skip link, header, navigation labels, social links, PDF version, and video version to remain localized, so that the entire site chrome stays usable in Polish.

8. As a visitor, I want the education, contact, skills, captcha, toast, and form labels to remain localized, so that every interaction outside the main page still speaks my language.

9. As a visitor, I want form validation and submission feedback to remain localized, so that validation errors, success messages, and server error messages are understandable in Polish.

10. As a visitor, I want the contact form's waiting, send, reset, and cancel labels to remain localized, so that the button state changes do not lose copy.

11. As a visitor, I want Experience titles, screenshot alternative text, social-card alternative text, and page metadata to remain localized consistently, so that visible and announced content match across HTML, structured data, and social cards.

12. As a visitor, I want the Experience slider's heading, button labels, dot labels, screenshot-link labels, and "More Info" accessible name to remain localized, so that keyboard and screen-reader users get complete labels in Polish.

13. As a visitor using a screen reader, I want composed labels such as "Go to Slide 3", "More Info — Role, Company", and "Role, Company — Watch Video" to be translatable as complete messages, so that translators can order and punctuate each label naturally.

14. As a visitor, I want the language changer flag to render without a transition that cannot complete during a full-page reload, so that the control stays visually stable and honest about its behavior.

15. As a visitor, I want not-found and temporarily unavailable pages to remain localized and fail closed with `noindex`, so that missing content is still accessible and search-safe.

16. As a visitor, I want page titles, descriptions, Open Graph metadata, structured-data graphs, and `Content-Language` headers to remain localized from the negotiated language, so that HTML SEO and sharing output do not regress.

17. As a search crawler or AI fetcher, I want Machine documents, Twins, the sitemap, robots policy, and the AI index to remain English-only and independent of the visitor's negotiated language, so that ADR-0002 remains true.

18. As a visitor, I want source-language pages to render through the source localizer without requiring a dictionary lookup, so that English pages remain available even if translation resolution fails.

19. As a site owner, I want translation resolution failures to keep their fail-closed retry behavior for localized page heads, so that a missing or malformed dictionary degrades safely and recovers on the next resolution.

20. As a site owner, I want the local translation catalog to remain the source of truth, so that no GT cloud project, API key, runtime translation service, or network credential is required to build or run the site.

21. As a site owner, I want `gt migrate --local` to convert the existing v11 dictionaries to v12 message-tree keys and carry every existing Polish translation forward, so that the migration preserves the authored copy already committed in the repository.

22. As a site owner, I want the three templated legacy messages to keep the same placeholder names (`role`, `company`, `title`) in their v12 templates, so that their existing Polish translations migrate one-to-one instead of creating new untranslated entries.

23. As a site owner, I want the static location message to remain a literal registered message, so that "Rzeszów, Poland" keeps its existing Polish translation "Rzeszów, Polska".

24. As a site owner, I want the new complete slider and accessible-name messages to have Polish translations composed from the existing fragments, so that promoting concatenated labels does not introduce English fallback copy.

25. As a translator, I want immediate UI prose to be expressed as tagged templates with named holes, so that I can translate complete sentences rather than reconstructing them from concatenated fragments.

26. As a translator, I want stored or domain-owned copy to be expressed as `msg` values rendered through `M`, so that copy shared by projections, validation, and UI has one message-tree identity.

27. As a translator, I want typed object holes such as `${{ role }}` and `${{ title }}` used instead of legacy `{role}` placeholder strings, so that placeholders are checked by TypeScript and extracted by v12.

28. As a maintainer, I want the official GT TanStack Start Vite plugin registered with the explicit translation loader, so that the app uses the supported v12 integration instead of custom compatibility code.

29. As a maintainer, I want the router factory to call the v12 router integration instead of the removed manual initializer, so that route hooks, request locale, and locale changes work through the supported integration.

30. As a maintainer, I want the request middleware removed from server startup, so that the codebase no longer depends on the removed `gtMiddleware` API.

31. As a maintainer, I want the root loader to return only the negotiated site language needed by the document shell and route state, so that the loader no longer carries translation snapshots or provider props.

32. As a maintainer, I want the manual root translation provider removed, so that the integration owns the provider and condition store instead of the root document duplicating framework plumbing.

33. As a maintainer, I want the root document to keep `<html lang>` tied to the negotiated site language, so that document language semantics remain correct.

34. As a maintainer, I want the language changer to stop using transitions, router invalidation, and a no-op reload override, so that it reflects the integration's real full-page reload behavior with less state.

35. As a maintainer, I want the GT compiler left at its default disabled mode for this migration, so that the migration does not add a Babel transform, auto-JSX injection, or a direct compiler dependency without a measured need.

36. As a maintainer, I want the obsolete v11 parsing flag removed from the GT configuration, so that v12 extraction and generation accept the configuration without warnings or errors.

37. As a maintainer, I want the explicit translation module to remain the single loader and localizer-resolution seam, so that dictionary loading, validation, and lookup are owned in one place rather than spread across the integration and tests.

38. As a maintainer, I want the translation loader's dictionary schema widened to accept v12 string-or-message-tree values while preserving the existing resolution error boundary, so that malformed catalogs still fail through the same typed error.

39. As a maintainer, I want explicit localizers built synchronously from the statically imported dictionaries, so that page heads and projections can resolve a locale without reading GT's ambient request state or global cache.

40. As a maintainer, I want `SOURCE_LOCALIZER` rebuilt with the v12 source lookup path instead of the removed fallback helper, so that source projections still format dynamic messages without consulting the translation catalog.

41. As a maintainer, I want `Translate` retyped to v12 `M`, so that pure projections and helpers accept strings or `msg` templates with typed values and no v11 function-call translator signature.

42. As a maintainer, I want pure helpers (`experienceHeadline`, `experienceImageAlt`, navigation items, and contact feedback) to keep injected `Translate` dependencies, so that domain and projection code stays testable without React hooks or ambient GT state.

43. As a maintainer, I want components to use `useGT()` for their own tagged prose and `useMessages()` where they delegate to helper-owned `msg` copy, so that the v12 API split is visible at each seam.

44. As a maintainer, I want all remaining literal `gt("...")` calls replaced by direct tagged templates, so that the codebase carries no v11 string-call wrapper or deprecated call pattern.

45. As a maintainer, I want conditional UI labels expressed as tagged templates in each branch, so that extraction still registers both labels without introducing dynamic string translation.

46. As a maintainer, I want static domain message constants to remain registered `msg("literal")` calls and translate through `M`, so that validation and page-content dictionaries remain extractable.

47. As a maintainer, I want `HOME_LOCATION` changed from a runtime template expression to a literal registered message, so that v12 extraction does not warn and skip it.

48. As a maintainer, I want only the affected v11 APIs replaced and no unrelated routing, data-loading, head, or UI behavior changed, so that the migration stays reviewable and reversible.

49. As a test author, I want a shared Vitest GT configuration/catalog initialization backed by the committed dictionaries, so that message-tree formatting and source-localizer tests work consistently outside the browser.

50. As a test author, I want the existing translation helpers (`testLocalizer` and `testTranslate`) to resolve explicit v12 localizers from the committed dictionaries, so that domain and cross-surface tests keep using the same seam.

51. As a test author, I want route-surface tests to render with the v12 provider/condition-store setup for each locale, so that hook and tagged-template behavior is verified at the highest existing HTML seam.

52. As a test author, I want the DocumentHead suite to mock the explicit localizer resolution seam rather than the removed internal GT getter, so that caching, retries, source bypass, and fail-closed behavior stay covered.

53. As a test author, I want the translation runtime suite to cover dictionary loading, variant fallback, validation, explicit localizer resolution, and source localizer behavior, so that the new loader contract has direct coverage.

54. As a test author, I want the dictionary coverage suite to understand v12 message-tree values, so that key parity, non-empty values, the identity allowlist, and Polish rendered output are still enforced.

55. As a test author, I want tests to assert externally visible copy and behavior rather than internal GT implementation details, so that future v12 patch upgrades do not break tests unnecessarily.

56. As a future maintainer, I want no new production abstraction or browser test harness added for this migration, so that the existing service, projection, and test seams remain intact.

57. As a future maintainer, I want ADR-0010 to record the v12 integration, tagged-template split, explicit localizer, reload, and compiler decisions, so that later changes have a clear rationale.

58. As a future maintainer, I want ADR-0006 amended where its v11 mechanics are now stale while its data-language decision remains intact, so that historical decisions are not silently rewritten.

59. As a future maintainer, I want the glossary to define Message tree and Tagged translation, so that the new v12 vocabulary is used consistently in code, specs, and reviews.

60. As a reviewer, I want the regenerated `src/_gt` catalogs committed with the migration, so that `npm run gt:check` passes and the repository contains the exact migrated dictionaries.

## Implementation Decisions

### GT v12 integration and configuration

- Use the official General Translation v12 TanStack Start integration: register the GT TanStack Start Vite plugin with an explicit path to the existing single translation-loader module, and call the v12 router integration from the router factory.
- Leave GT compiler options at the default `type: "none"`. Do not enable the Babel compiler, auto-JSX injection, or add a direct `@generaltranslation/compiler` dependency in this migration.
- Remove the obsolete v11 parsing flag (`autoderive`) from the GT configuration while retaining the default locale, supported locales, and catalog output pattern.
- Remove the manual GT initialization from the router, the `gtMiddleware` registration from server startup, and the manual root provider/snapshot plumbing.
- Accept the integration's native full-page locale reload because locale routing stays disabled. Remove the no-op reload override, transition state, router invalidation, and the flag-flip exit animation from the language changer; render the current flag directly with the existing button styling.
- Keep the root loader minimal: it reads the current GT locale, maps it to the existing site-language model, and returns only the language needed for route state, headers, head language, and the document shell. Keep `<html lang>` tied to that language.
- No GT cloud project, API keys, runtime translation service, or network credential is introduced. All copy remains in the committed local catalogs.

### Translation model and explicit Localizers

- Keep the `Localizer` shape (`language` plus `translate`) and pure-projection ownership. Retype `Translate` to v12 `M`, accepting plain strings, `msg` messages, and null/undefined with optional value overrides.
- Keep one explicit translation module as the owner of dictionary loading and explicit localizer resolution:
  - Load English and Polish catalogs through the existing static per-locale import map in the Effect loader.
  - Widen catalog validation from string-only values to v12 dictionary values (string or message-tree content) while preserving `LocalizerResolutionError` wrapping for load and validation failures.
  - Resolve a localizer for a requested site language by constructing a v12 `createMessages` renderer with a fixed locale and a dictionary lookup keyed by the lookup options' `$_hash`.
  - Do not use ambient `getGT`/`getMessages` or the global `I18nCache` for explicit localizers, because those read the current runtime locale and reintroduce request/test coupling.
- Rebuild `SOURCE_LOCALIZER` with `createMessages` and v12 `lookupSource` for the source language, replacing the removed v11 fallback helper. It must bypass translation lookup while still formatting source message trees with holes.
- Keep the existing `DocumentHead` caching, source-bypass, failure-retry, and fail-closed behavior over the explicit localizer seam.
- Static domain copy remains registered `msg("literal")` values and translates through `M`; plain strings passed to `M` perform message-tree dictionary lookup, while `SOURCE_LOCALIZER` bypasses that lookup.

### Tagged-template and message-authoring split

- Use direct tagged templates (`t` from `useGT()`) for immediate component, loader, head, and UI prose. All existing literal `gt("...")` calls become direct tagged templates with no v11 string-call wrapper.
- Conditional labels become tagged templates inside each branch (for example, waiting versus idle submit labels and the language-switch label), so extraction sees both messages.
- Keep pure helpers taking an injected `Translate`:
  - `experienceHeadline` and `experienceImageAlt` construct v12 `msg` templates per call with named object holes: `role` and `company` for employment headlines, `role` for portfolio headlines, and `title` for screenshot alt text. Do not use legacy `{placeholder}` strings or module-scope placeholder messages.
  - Navigation items use module-level `msg` constants for the five static labels and continue translating the social-profile names already stored as `msg` values. The header uses tagged templates for its own prose and passes `useMessages()` to the navigation helper.
  - Contact feedback uses module-level `msg` constants for its feedback titles and descriptions, and its UI callers pass `useMessages()` instead of the old string translator.
- Keep the existing v12 static domain registrations (site metadata, page copy, downloads, page-head/graph copy, form field and schema validation messages, and captcha validation messages) as literal `msg` calls so extraction continues to register them.
- Replace `HOME_LOCATION`'s runtime template expression with the literal `msg("Rzeszów, Poland")`, because v12 extraction only registers literal or hole-free message calls. Keep `HOME_LOCALITY = "Rzeszów"` for the postal-address value.
- Promote the following composed labels to complete tagged-template messages with object holes:
  - Screen-shot link labels: `${{ role }}, ${{ company }} — Live Link` and `${{ role }}, ${{ company }} — Watch Video`.
  - Slide-dot label: `Go to Slide ${{ number }}` with the value being the one-based slide index.
  - Slide-header accessible name: `More Info — ${{ role }}, ${{ company }}`; the button title remains `t\`More Info\``.
- Supply the new Polish entries by composing the existing translated fragments: `${{ role }}, ${{ company }} — Link na Żywo`, `${{ role }}, ${{ company }} — Zobacz Video`, `Przejdź do Slajdu ${{ number }}`, and `Więcej Informacji — ${{ role }}, ${{ company }}`.
- Keep all other copy unchanged. The old `Go to Slide` dictionary key becomes unused when the complete slide-dot message replaces it and is removed by generation; `More Info`, `Live Link`, and `Watch Video` remain because they are still used by the button title and Experience links.

### Dictionary migration and catalog guarantee

- Run `gt migrate --local` first, before editing source call sites, to convert the legacy 103-entry English and Polish catalogs to v12 message-tree hashes and verify that every Polish value carries forward. Because migration can keep old hashes until generation, verify the old-to-new mapping rather than only the temporary key count.
- Preserve placeholder names so the three legacy templated messages carry their existing Polish translations one-to-one:
  - `{role} at {company}` / `{role} w {company}`
  - `Portfolio project: {role}` / `Projekt osobisty: {role}`
  - `Screenshot of {title}` / `Zrzut ekranu przedstawiający {title}`
- Preserve the existing literal translation for the home location: `Rzeszów, Poland` / `Rzeszów, Polska`.
- After updating source call sites, run `npm run gt:generate` to reconcile the migrated catalogs with the new message-tree sources, add the new composed-label entries, and remove obsolete keys. Verify no legacy translation was silently replaced by source fallback; restore or re-supply any missing Polish value explicitly and report it.
- Commit both regenerated catalogs and keep `npm run gt:validate` and `npm run gt:check` green.

### Test migration

- Add `gt-react` as an explicit dev dependency at the installed v12 version if tests import its provider/testing entry.
- Add shared Vitest GT configuration/catalog initialization using the committed dictionaries so message-tree formatting and source-localizer resolution work in tests without per-file bootstrapping.
- Keep `testLocalizer` and `testTranslate` as explicit dictionary-backed v12 localizers for English and Polish, initialized before tests that use them.
- Update route-surface tests to render with v12 provider/condition-store setup per locale and committed dictionaries instead of the removed snapshot/provider exports.
- Update DocumentHead service tests to mock the explicit localizer resolution seam instead of the removed internal getter, preserving source bypass, caching, concurrent sharing, failure retry, and fail-closed assertions.
- Adapt the translation runtime tests to verify dictionary loading/validation (including message-tree values), locale-variant fallback, explicit localizer construction, and source localizer behavior.
- Adapt domain/cross-surface tests and `testTranslate` call sites to v12 `M` and `msg` templates; tests that previously passed a plain string-identity translator should use the source/dictionary-backed translator or a v12-compatible test translator.
- Adapt the dictionary coverage suite to v12 hash/message-tree dictionaries while preserving key parity, non-empty-value checks, the declared identity allowlist, and rendered Polish/English output checks for every registered source, including placeholders in the three migrated templates and the new composed labels.
- Remove all dependencies on removed v11 APIs and internals (`initializeGT` manual setup, `gtFallback`, `getGTInternal`, `GTFunctionType`, snapshot exports, old provider exports).
- Keep tests on the existing route-surface, translation-runtime, domain/cross-surface, and dictionary-coverage seams. Do not add a new production seam or a browser/DOM test harness; verify native reload behavior through type/build/runtime checks.

### Documentation

- Add ADR-0010 recording the v12 integration decisions: official plugin/router integration, explicit dictionary-backed Localizers, tagged `t` versus `msg`/`M` split, native locale reload, compiler type `none`, and local-only catalog workflow.
- Append an amendment note to ADR-0006 identifying the v11 mechanics that no longer apply (removed request middleware, manual provider/snapshot plumbing, root loader carrying locale and translations) while leaving its decision that data reads take the negotiated language at each data entry intact.
- Keep ADR-0001, ADR-0002, ADR-0003, ADR-0007, ADR-0008, and ADR-0009 intact; ADR-0003's hook ownership remains accurate under v12.
- Add targeted glossary definitions for **Message tree** and **Tagged translation** under Localization vocabulary.

## Testing Decisions

A good test asserts externally visible copy, rendering, or documented behavior through the same seam callers use. It should not pin private helper composition, framework-internal cache layout, or exact GT implementation details beyond the public contracts this site relies on.

### Seams and coverage

1. **Route-surface rendering seam** — existing route-surface tests render route components with the v12 provider and condition-store setup against committed dictionaries. Cover tagged UI copy, helper-mediated copy, and the simplified language-changer markup in English and Polish. Preserve the existing route/head/header/not-found/fail-closed assertions and rendering of localized page headings.

2. **Translation runtime seam** — existing translation-loader tests cover catalog loading, locale variants, fallback, schema validation, explicit localizer construction, and source-localizer behavior. Existing DocumentHead service tests mock the explicit localizer resolver and preserve source-language bypass, successful cache sharing, fallback on resolution failure, and retry on a new match chain.

3. **Domain and cross-surface seam** — existing domain and cross-surface tests use `testLocalizer`, `testTranslate`, and `SOURCE_LOCALIZER` to exercise v12 `M` and `msg` templates through page heads, structured-data graphs, Twins, Experience headlines and image alt text, contact feedback, and localized static pages. Update feedback tests to use a source-aware translator instead of a string-only identity function.

4. **Dictionary coverage seam** — the translation-coverage test treats English and Polish catalogs as v12 message-tree dictionaries. It keeps key-set parity, non-empty values, the identity allowlist, and the guarantee that Polish renders the committed Polish value rather than the English source, while English renders its formatted source. Samples must cover all placeholders used by the migrated and new messages (`role`, `company`, `title`, and `number`) and must not use legacy fallback helpers.

### Prior art

- Route rendering and head assertions follow the existing route-surface and unavailable-fallback suites.
- Localizer cache, failure, and source behavior follow the existing DocumentHead service suite and localized-head projection suite.
- Cross-surface identity and localization consistency follow the existing cross-surface identity suite and page-projection tests.
- Catalog parity and translator output checks follow the existing translation-coverage suite.

### Verification plan

1. Run `gt migrate --local` before source edits and verify all legacy English/Polish entries, including the three templated messages and home location, mapped to v12 keys with Polish values carried.
2. Complete the runtime, component, helper, integration, test, and documentation changes; add the new composed-label Polish messages.
3. Run `npm run gt:validate`, `npm run gt:generate`, and `npm run gt:check`; confirm the committed catalogs contain no unintended additions, removals, or English fallback values.
4. Run the full test suite, `npm run type-check`, `npm run lint`, the production build, and `git diff --check`.
5. Smoke-check locale negotiation and the language switch in the running app, including the full-page reload behavior, while keeping automated reload verification to the existing non-browser test seams.

## Out of Scope

- Creating or configuring a General Translation cloud project, API credentials, remote translation uploads, or runtime translation services.
- Enabling locale-prefixed URLs or `localeRouting`; single-URL language negotiation remains governed by ADR-0001.
- Enabling the GT Babel compiler, auto-JSX injection, compile-time hash optimizations, or adding `@generaltranslation/compiler` as a direct dependency.
- Translating Machine documents, Twins, sitemap, robots policy, or the AI index; English-only machine surfaces remain governed by ADR-0002.
- Changing routes, canonical URLs, page heads, structured-data semantics, search policy, data loading, or Effect service boundaries beyond the integration mechanics required by v12.
- Changing authored copy beyond the complete composed-label messages and their Polish values composed from existing translations; preserving the language-switch flag animation is explicitly not required.
- Adding a browser/DOM/e2e test harness or unrelated test tooling; the only new dependency expected is the explicit `gt-react` dev dependency if needed by tests.
- Rewriting ADR-0006's historical decision record wholesale or adding unrelated ADRs/glossary terms.
- Converting unrelated native operations or files to Effect modules beyond the code touched by this migration.

## Further Notes

- v12 `GT` is tagged-template-only; old `gt("literal")` calls no longer type-check, so the call-site conversion is part of the migration rather than an optional cleanup.
- v12 `msg("literal")` still returns a plain string for extraction/registration, but `m`/`M` hashes that string as a message-tree message and performs dictionary lookup. Only the source lookup path bypasses translation lookup.
- v12 extraction accepts `msg` literal calls or `msg` tagged templates; a runtime expression inside `msg(...)` is skipped with a warning. That is why `HOME_LOCATION` must become a literal and why dynamic helpers construct `msg` tagged templates inside the function.
- Keeping placeholder names identical to the legacy ICU names is what makes the three legacy Polish translations carry through local migration; changing a placeholder name would create a new dictionary entry and require a fresh Polish value.
- The shared test setup must initialize GT configuration because message-tree formatting and `SOURCE_LOCALIZER` rely on the configured GT locale/formatting behavior, even when explicit localizers avoid the global request/cache state.
- Native full-page reload changes the visual behavior of the language changer: `AnimatePresence` exit animations cannot finish before reload, and `initial={false}` suppresses mount animation, so the transition wrapper adds complexity without observable effect.
- The old `Go to Slide` dictionary key is intentionally expected to disappear after generation; the other existing composed fragments remain registered because they are still used elsewhere or as the standalone "More Info" title.
