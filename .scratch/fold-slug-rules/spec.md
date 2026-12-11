# Fold the slug rules into the localized Experience asset module

Status: implemented
Date: 2026-12-11
Scope: Move the two localized Experience slug-set rules behind `localizedExperienceAsset`'s existing interface, so the module that decides publication owns its invariant, while every published value and failure mode stays unchanged.

## Problem Statement

The rule that decides which localized Experience bundles are publishable is split across two features. `localizedExperienceAsset` enforces the publication policy, but its slug-set rules live in `experience/domain/helpers.ts`, an interface that also serves the Page head, Twin, Structured-data graph, and AI index. That module exports two dataset rules no Experience Surface reads.

The only production caller of `hasUniqueSlugs` and `haveSameExperienceSlugs` is `assets.ts`. The data feature therefore reaches into the experience feature's presentation helpers for its own invariant: the module that decides publication imports the rule it is enforcing from a module it otherwise does not need. Understanding publishability requires bouncing between two features.

The real-data test in `data.test.ts` also imports `haveSameExperienceSlugs` to ask the production rule whether the production output agrees. Once the rule is private, that import cannot stay; the test's independence from the implementation is worth fixing while the seam is open.

## Solution

Move `slugSet`, `hasUniqueSlugs`, and `haveSameExperienceSlugs` into `data/domain/assets.ts` as private functions. `localizedExperienceAsset` keeps its exact signature and value shape. `experience/domain/helpers.ts` keeps only the projections its own Surfaces read and stops exporting dataset rules.

The publication matrix stays byte-for-byte the same: pair disagreement or a duplicate in either decoded bundle withholds both locales; a lone decoded bundle is gated only by its own uniqueness. The existing comments move with the rules.

Tests move to the asset seam. The direct `haveSameExperienceSlugs` block leaves `helpers.test.ts`; `assets.test.ts` gains the two input shapes the direct block covered but the builder cases did not: a duplicate on the English side while Polish is valid, and an extra slug only in Polish. `data.test.ts` replaces its production-rule import with a test-local unique-and-sorted slug oracle.

## User Stories

1. As a maintainer, I want the module that decides publication to own its rules, so that publishability is one local concern instead of a cross-feature lookup.

2. As a maintainer, I want `experience/domain/helpers.ts` to export only projections its Surfaces read, so that its interface does not carry dataset rules no Experience Surface uses.

3. As a Data maintainer, I want the data feature to stop importing Experience helpers for its own invariant, so that the dependency is not inverted for a rule only Data enforces.

4. As a reviewer, I want every localized bundle to publish or withhold exactly as before, so that this fold hides no output change.

5. As a reviewer, I want pair disagreement and duplicates in either decoded bundle to keep withholding both locales, so that a malformed side cannot publish its valid partner.

6. As a reviewer, I want a lone decoded bundle to stay gated only by its own uniqueness, so that the one-sided check the 2026-12-08 review marked load-bearing stays covered.

7. As a test author, I want the moved rules proven through `localizedExperienceAsset`, so that tests exercise the same seam `Data` calls.

8. As a test author, I want the duplicate and extra-slug input shapes preserved at that seam, so that deleting the direct rule tests loses no publication behavior.

9. As a test author, I want the shipped JSON checked with a test-local oracle, so that the real-data test cannot agree with a bug in the production rule.

10. As a future contributor, I want no new module, adapter, service, branded type, keyed map, or registry, so that this remains a relocation behind an existing interface.

11. As a maintainer, I want no ADR or glossary change, so that the settled Experience, Localizer, and Page address vocabulary stays stable.

## Implementation Decisions

- Move `slugSet`, `hasUniqueSlugs`, and `haveSameExperienceSlugs` from `src/features/experience/domain/helpers.ts` to `src/features/data/domain/assets.ts` as private functions. Drop their `export` keywords; keep their names, signatures, and comments verbatim.

- `localizedExperienceAsset(english, polish) => LocalizedAsset<A>` keeps its exact signature, result shape, and branch behavior. The only import change in its module is the source of the private rules; `HashSet` moves with them.

- `experience/domain/helpers.ts` keeps `experienceFromList` and the projection helpers. Remove the now-unused `HashSet` import and the three slug-set functions.

- Do not move `experienceFromList`, the `ExperienceSlug` schema, or `RESERVED_ROOT_SLUGS`. Exact-slug lookup is shared by the index loader and Twins, and the slug grammar is decode-time model validity; neither is a bundle-publication rule.

- Preserve the publication matrix exactly, including the asymmetry: when both bundles decode and either one has a duplicate slug or the two disagree, both locales are withheld; when only one bundle decodes, only that bundle's uniqueness gates it.

- Preserve the comments explaining the pair agreement and the one-sided uniqueness check. The left-uniqueness clause inside `haveSameExperienceSlugs` is mathematically redundant given the other checks, but it stays: this change freezes behavior and does not simplify the rule.

- Delete the `haveSameExperienceSlugs` import and `describe` block from `src/features/experience/domain/__tests__/helpers.test.ts`.

- Keep the five existing `assets.test.ts` cases. Add a duplicate-on-the-English-side case and an extra-slug-only-in-Polish case, matching the input shapes the deleted direct tests covered. Prove outcomes through `localizedExperienceAsset`, not private helpers.

- Replace the `haveSameExperienceSlugs` import in `src/features/data/services/__tests__/data.test.ts` with a test-local oracle: extract each published bundle's slugs, assert the array has no duplicates via a `Set`, sort, and compare the two arrays. The test keeps proving that the shipped JSON publishes both locales with the same unique identities, without importing the implementation it checks.

- No ADR and no glossary term: this is a reversible, behavior-preserving relocation behind an existing interface. Cite the 2026-12-08 typewriter review's one-sided uniqueness decision and the 2026-12-11 architecture review candidate.

## Testing Decisions

- A good test asserts published behavior through the seam its caller uses. For the moved rules that seam is `localizedExperienceAsset`; for the shipped assets it is `Data.experienceList`.

- No new runtime seam and no new test file. `assets.test.ts` already covers acceptance regardless of order, pair disagreement, a right-side duplicate, and both one-sided cases. Add only the two missing input shapes from the deleted direct tests.

- The deleted direct tests are not ported wholesale: the builder cases already prove the same outcomes. The duplicate-on-the-left fixture pins that English duplication withholds both locales even when Polish is valid; the extra-in-Polish fixture pins the opposite length direction from the existing missing case. The left-uniqueness clause is redundant, so these fixtures pin published outcomes, not implementation clauses.

- `data.test.ts` keeps the real-data check but uses a test-local oracle. This removes the circular import and makes the oracle independent of the rule: a faulty builder and a faulty rule can no longer agree with each other through the same helper.

- The remaining `helpers.test.ts` coverage for `experienceFromList`, `excerpt`, keywords, and links stays untouched.

- Verification: `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`, `npm run gt:check`, and `git diff --check`.

## Out of Scope

- Moving `experienceFromList` into the asset module or changing the loader/Twin read surface to a slug-keyed asset.

- Moving the `ExperienceSlug` grammar or `RESERVED_ROOT_SLUGS` out of the Experience model schema.

- Changing `LocalizedAsset`'s shape, adding a branded publishable type, a slug-keyed map, a new module, adapter, service, Layer, or registry.

- Changing which bundles publish, the one-sided uniqueness behavior, the comments' rationale, or any published manifest, Twin, sitemap, AI index, or JSON-LD value.

- Simplifying `haveSameExperienceSlugs` even though one clause is redundant.

- An ADR or a glossary term.

## Further Notes

- The candidate is from the 2026-12-11 architecture review, recommendation "Worth exploring". Its deletion test: delete the asset module and the pair agreement and uniqueness checks reappear in `Data.make`; delete the moved rules and `localizedExperienceAsset` must re-express them. The policy is load-bearing, and the move concentrates it behind the interface that already tests it.

- This preserves the one-sided uniqueness check the 2026-12-08 typewriter review marked load-bearing. `assets.test.ts` already covers the one-sided duplicate case.

- The left-side uniqueness clause in `haveSameExperienceSlugs` follows from right-side uniqueness, equal length, and right-subset-of-left. It is kept for readability and behavior freeze; a future change may remove it without changing published outcomes, but not as part of this fold.

- The data feature keeps importing the `Experience` type for the generic constraint; only the helpers dependency disappears.

- The review card lists `assets.ts`, `experience/domain/helpers.ts`, `assets.test.ts`, `helpers.test.ts`, and `data.test.ts`. No other file should change.
