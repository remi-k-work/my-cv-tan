# Retire the ExperiencePublication memo module

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

The `ExperiencePublication` Effect service is a one-line identity memo wrapping the pure Experience publication projection. Its interface is as wide as its implementation, it is required in both managed runtimes and in every page-loader signature, and it shares its name with the pure `ExperiencePublication<Entry>` domain interface. Discovery already bypasses the service and calls the pure projection directly, while the page-head cache silently depends on the memo returning the same array objects across loader calls.

From the site owner's perspective, nothing is visibly broken today, but a stateless projection has been turned into an Effect environment requirement and a hidden object-identity chain across the Data assets, the publication memo, the page-head cache, and the per-match-chain head cache. Understanding when publication or a Page head is reused requires tracing references that do not appear in any interface, and tests must provide a layer simply to load an overview or detail page.

## Solution

Retire the `ExperiencePublication` service and its test. Loaders call the pure `projectPublishedExperiences` projection directly and accept fresh publication arrays per loader call, with no memo replacement; the pure domain publication module and its `ExperiencePublication<Entry>` type stay unchanged. All publication layers, environment parameters, and loader type requirements are removed from both managed runtimes and the loaders, and the server page-loader runner drops the extra generic environment it only needed to thread the layer.

The document-head page cache takes ownership of its own stable keys. It keys a cached Page head by page kind plus the address's canonical and Twin URLs, stores the page content alongside the head, reuses the head only when the new content is value-equal via Effect `Equal`, and replaces it otherwise. The cache lives in an Effect `HashMap` inside each per-localizer closure, so it holds at most one head per live address and no longer depends on publication array identity.

Existing loader and document-head tests are updated at their current seams: memo-specific tests are deleted, the overview head-cache test proves reuse across fresh but equal arrays and rebuild on changed content, and the detail alternate-address test stays. No ADR, glossary, dependency, translation, route, Surface, or runtime contract changes.

## User Stories

1. As a future maintainer, I want the `ExperiencePublication` Effect service and its test deleted, so that a one-line identity memo no longer exists as an Effect environment requirement.
2. As a future maintainer, I want page loaders to call the pure Experience publication projection directly, so that publication is a pure transformation rather than a runtime service.
3. As a future maintainer, I want one name for Experience publication, the pure domain `ExperiencePublication<Entry>` contract, so that the service and domain type no longer collide.
4. As a future maintainer, I want the pure experience-domain publication module kept unchanged, so that deduplication, Crawl policy, authored order, and kind grouping remain exactly as they are.
5. As a future maintainer, I want loaders to accept fresh publication arrays on every call with no memo replacement, so that recomputing the small dataset is preferable to a hidden identity contract.
6. As a future maintainer, I want the publication layer removed from the server managed runtime, so that server startup no longer wires a stateless memo.
7. As a future maintainer, I want the publication layer removed from the client managed runtime, so that client startup no longer wires a stateless memo.
8. As a future maintainer, I want the publication requirement removed from the client loader helper and page-loader type, so that loading a page needs no publication Effect service.
9. As a future maintainer, I want the publication requirement removed from the server loader and its runner, so that the server page-loader runner returns to its `Data | HtmlUnavailableFallback` environment.
10. As a future maintainer, I want tests to stop providing `ExperiencePublication.layer` where they only call loaders, so that loader tests exercise the actual pure dependency graph.
11. As a future maintainer, I want Discovery and loaders to share the same pure publication projection without either relying on a memo, so that both Surface families derive the same published groups from the same policy.
12. As a future maintainer, I want the page-head cache to own its keys instead of relying on publication array identity from another feature, so that head reuse does not break when publication arrays are fresh.
13. As a future maintainer, I want page-head cache keys derived from the page kind and the address's canonical and Twin URLs, so that each cached head is explicitly tied to the route address it serves.
14. As a future maintainer, I want a cached Page head reused when fresh page content is value-equal to the stored content, so that repeated loads with identical content still share the same head.
15. As a future maintainer, I want a cached Page head rebuilt when the overview employment group changes, so that stale metadata is never published for changed content.
16. As a future maintainer, I want a cached Page head rebuilt when the overview portfolio group changes, so that both overview groups independently invalidate the cached head.
17. As a future maintainer, I want a cached Page head rebuilt when an education list changes, so that education metadata follows its content.
18. As a future maintainer, I want a cached Page head rebuilt when an Experience changes, so that detail metadata and structured data follow the Experience content.
19. As a future maintainer, I want a cached Page head replaced when its address's canonical or Twin URL changes, so that alternate addresses never receive another address's links.
20. As a future maintainer, I want contact pages to use the same explicit cache mechanism, so that all page kinds share one predictable cache contract.
21. As a future maintainer, I want the page-head cache held in an Effect `HashMap` inside the per-localizer closure, so that map operations follow the repository's Effect module convention.
22. As a future maintainer, I want at most one cached head per live page address and replacement on mismatch, so that the cache does not grow through WeakMap content-array keys or retain replaced content.
23. As a future maintainer, I want each localizer to keep its own page-head cache, so that localized heads are never shared across languages.
24. As a visitor or crawler, I want every indexable Page head to keep the same metadata, links, and structured data, so that changing the cache mechanism does not alter rendered HTML.
25. As a visitor or crawler, I want root, not-found, unavailable, fallback, and indexability decisions to stay unchanged, so that the head-resolution contract remains intact.
26. As a visitor or crawler, I want overview and detail page loaders to keep returning the same filtered, grouped, and ordered data, so that Surface output is unchanged.
27. As a reader of Discovery documents, I want Discovery catalog output to stay unchanged, so that sitemap, AI index, and Twins keep matching loader publication.
28. As a future maintainer, I want the `DocumentHead` service's per-match-chain resolution cache left untouched, so that this change stays focused on retiring the publication memo rather than redesigning head identity end to end.
29. As a reviewer, I want the obsolete `ExperiencePublication` service test deleted, so that no test protects a memo that no longer exists.
30. As a reviewer, I want the loader test asserting publication reuse by source-list identity deleted, so that tests do not pin removed memo behavior.
31. As a reviewer, I want the loader test comparing loader output with Discovery kept, so that publication parity remains covered.
32. As a reviewer, I want the overview head-cache test rewritten with fresh but equal content arrays proving reuse and changed groups proving rebuild, so that the new content-based cache contract is covered at the existing seam.
33. As a reviewer, I want the detail alternate-address head test kept, so that canonical and Twin link swapping remains covered.
34. As a reviewer, I want no new test harness or test seam introduced, so that existing domain, loader, and surface seams remain the only coverage.
35. As the site owner, I want no new dependency, translated string, runtime boundary, or data/schema change, so that the refactor carries no product-side cost.
36. As a reviewer, I want no ADR or `GLOSSARY.md` change, so that documentation reflects that the pure-projection policy already covers this retirement and no domain term changed.
37. As a future maintainer, I want the change limited to the experience publication service boundary, page loaders, managed runtimes, and document-head page cache, so that unrelated architecture candidates are not pulled in.
38. As a developer, I want typecheck, lint, and the full test suite green after the change, so that the retirement is verified before commit.

## Implementation Decisions

### Service retirement

- Delete the `ExperiencePublication` Effect service and its dedicated test.
- Keep the pure experience-domain publication module and its `ExperiencePublication<Entry>` interface unchanged; the pure projection remains the single publication policy for loaders, Discovery, and Twins.
- Loaders call `projectPublishedExperiences` directly for the overview groups and the detail lookup, accepting fresh arrays on each call; no loader-level or module-level memo replaces the service.
- Remove every `ExperiencePublication` layer and environment requirement from the server and client managed runtimes, loader helper types, server loader, and tests.
- Remove the server page-loader runner's extra generic effect environment, which existed only to thread the publication layer; keep its `Data | HtmlUnavailableFallback` environment and required-data/unavailable tracking unchanged.

### Page-head cache

- The per-localizer document-head cache keys cached Page heads by page kind plus the address's canonical and Twin URLs.
- Each cache entry stores the page content it was built from alongside the head; a lookup reuses the head only when the incoming page content is value-equal to the stored content using Effect `Equal`, and otherwise rebuilds and replaces the entry.
- All page kinds — overview, education, contact, and experience — use this one mechanism; there is no overview-specific employment-identity comparison or content-array WeakMap key.
- The cache lives in an Effect `HashMap` inside the per-localizer closure, so it holds at most one head per live address and does not retain replaced content beyond replacement of the entry.
- Each localizer keeps its own cache; root, not-found, unavailable, fallback, and indexability paths are unchanged.
- The `DocumentHead` service's per-match-chain resolution cache and its `Semaphore`/`WeakMap` structure are unchanged; the broader head-cache redesign is a separate candidate.

### Boundaries and conventions

- Use Effect modules for value operations in edited and new code (`Equal` for content equality, `HashMap` for the cache), per ADR-0008.
- Keep modules in their existing layers, following ADR-0009; no new shared abstraction, runtime boundary, context tag, dependency, or translation is introduced.
- No ADR or `GLOSSARY.md` change: ADR-0003 already states that stateless projections stay pure, and no domain term changes.
- No Experience data, schema, URL, content, route, Discovery, or Surface output changes.

## Testing Decisions

- **What makes a good test:** assert external behavior at existing module seams, not cache internals or implementation details; prefer existing seams and add no new test infrastructure.
- **Loader seam:** remove `ExperiencePublication.layer` from loader tests and the route-surface test setup; delete the test asserting publication reuse by immutable source-list identity; keep the concurrency, loader/Discovery publication parity, known-slug, not-found/unpublished-slug, education/contact, and server-loader-language tests.
- **Service seam:** delete the `ExperiencePublication` service test with the service.
- **Document-head domain seam:** rewrite the overview head-cache test to pass fresh but value-equal arrays and assert the head is reused, and to change the employment group and the portfolio group separately and assert a new head each time; keep the detail alternate-address test, root/leaf head tests, and the existing reuse tests at this seam. Prior art: the existing localized-heads domain tests.
- **No new harness:** no component, runtime, browser, benchmark, or cache-unit test harness is introduced.
- **Verification:** typecheck, lint, and the full test suite must be green.

## Out of Scope

- The broader candidate to make the `DocumentHead` MatchChain/WeakMap/Semaphore allocation explicit in one cache module.
- Changing publication policy, deduplication, Crawl policy, authored order, kind grouping, or the pure domain publication module.
- Changing loader return shapes, Data schemas, assets, Experience data, routes, URLs, or Discovery outputs.
- Reintroducing memoization in loaders, publication, or another module.
- Adding dependencies, translated strings, `prefers-reduced-motion` branches, runtime layers, or shared abstractions.
- Changing ADRs or `GLOSSARY.md`.
- Revisiting other architecture candidates such as screenshot wrappers, the Embla rail module, or Typewriter work.

## Further Notes

- This spec came from the architecture review candidate "Retire the ExperiencePublication memo module", followed by the grilling decisions on service deletion, loader/runtime cleanup, page-head cache key ownership, scope against the separate head-cache candidate, test changes, and documentation boundaries.
- Discovery already calls the pure publication projection directly and its catalog service caches the projection once; the loader parity test remains the guard that loaders and Discovery publish the same Experience families.
- The existing overview head-cache test currently uses stable publication arrays; after this change it must use fresh arrays with equal content to prove the new content-based cache contract.
