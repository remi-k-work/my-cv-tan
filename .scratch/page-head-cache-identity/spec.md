# Make the Page head cache's identity contract explicit

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

After retiring the Experience publication memo and giving the localized Page head cache explicit keys, one hidden identity contract remains in the Document head pipeline. The `DocumentHead` service keeps a weak cache keyed by the identity of a route match chain, guarded by a semaphore, so that the route's root head, page head, and response headers reuse one resolution while they all receive the same match-chain object. Whether a resolved Localizer, a route state, or a source-copy fallback is reused depends on that object reference rather than on anything visible in the service interface.

From the site owner's perspective, rendered metadata and response headers are correct today. The cost is maintainability and testability: a future maintainer cannot tell from `DocumentHead` when resolution is reused or retried, tests pin object identity and cached-effect behavior instead of observable head output, and a failed dictionary lookup is retried only when the caller happens to pass a new match-chain object. The identity contract also keeps a lock on the shared service across unrelated resolutions for no behavior the Locals need.

## Solution

Remove the per-match-chain resolution cache and its semaphore from `DocumentHead`. Each call to `state`, `root`, or `page` derives the route state directly from the supplied match chain, and no match-chain reference is ever used as a cache key. Successful Localizer resolution remains shared per site language through the existing success-only cache, including concurrent first callers; failed resolution is never retained, so each callback retries and fails closed to source copy with no-index metadata.

`localizedHeads` stays the single owner of built Root heads and Page heads, keyed explicitly per Localizer by page type, canonical and Twin URLs, and value-equal page content. `DocumentHead` remains the Effect service and runtime boundary that resolves the Localizer and composes state, root, and page over those helpers. Route adapters, route head callbacks, and response headers keep their current interface and output.

The existing document-head service tests that pin match-chain reference caching are rewritten at the same seam for the remaining contract: equal output for equal matches, shared successful Localizer resolution across repeated and concurrent calls, and fail-closed fallback that retries on a later call. Existing localized-heads and route-surface tests stay. No ADR, `GLOSSARY.md`, dependency, translation, data, route, or runtime-layer change is needed.

## User Stories

1. As a future maintainer, I want the per-match-chain resolution cache and its semaphore deleted from `DocumentHead`, so that head resolution has no hidden object-identity contract.
2. As a future maintainer, I want every `DocumentHead` call to derive route state from the match chain it receives, so that reuse never depends on the match-chain reference.
3. As a future maintainer, I want repeated calls with the same match chain to produce equal route state and head output, so that correct behavior is observable through values rather than object references.
4. As a future maintainer, I want distinct match chains with equal content to produce equal route state and head output, so that navigation identity does not affect a page's result.
5. As a future maintainer, I want successful Localizer resolution shared per site language through the existing success-only cache, so that the dictionary is resolved once and reused across root head, page head, and response headers.
6. As a future maintainer, I want concurrent successful Localizer resolutions to share one in-flight dictionary load, so that parallel head and header work does not duplicate loading.
7. As a future maintainer, I want a Source language request to bypass dictionary resolution entirely, so that English metadata stays available without loading a dictionary.
8. As a future maintainer, I want a failed Localizer resolution never retained, so that a later call retries instead of replaying a stale failure.
9. As a future maintainer, I want each route callback to retry a failed Localizer resolution, so that headers and each head callback independently reach the fail-closed source-copy result.
10. As a future maintainer, I want a Localizer resolution failure logged as a warning, so that the degraded metadata path remains visible in runtime logs.
11. As a visitor or crawler, I want a failed Localizer resolution to publish source-copy page metadata with no-index robots directives, so that dictionary failure never produces indexable localized metadata.
12. As a visitor or crawler, I want response headers to keep `noindex` when Localizer resolution fails, so that header and page metadata stay consistent on the fallback path.
13. As a visitor or crawler, I want the Root head to keep its localized conservative metadata on success and fall back to source copy on failure, so that the document shell behavior is unchanged.
14. As a visitor or crawler, I want the Not-found fallback and the Unavailable fallback to keep their current metadata, links, and structured-data behavior, so that degraded and missing pages remain unchanged.
15. As a visitor or crawler, I want successful page heads to keep the same metadata, canonical and Twin links, and structured-data graphs, so that no rendered output changes.
16. As a visitor or crawler, I want successful response headers to keep the same negotiated language and indexable decisions, so that Negotiated HTML responses are unchanged.
17. As a future maintainer, I want `localizedHeads` to remain the single cache owner for built Root heads and Page heads, so that head reuse has one explicit home.
18. As a future maintainer, I want each Localizer to keep its own Root head and Page head cache, so that localized metadata is never shared across languages.
19. As a future maintainer, I want a cached Root head reused per Localizer for default and not-found states, so that repeated root head calls share immutable metadata.
20. As a future maintainer, I want Page head cache entries keyed by page type plus canonical and Twin URLs, so that each head is explicitly tied to the Page address it serves.
21. As a future maintainer, I want cached Page heads reused only when fresh page content is value-equal to the stored content, so that equal content shares a head without relying on array identity.
22. As a future maintainer, I want changed content or a changed Page address to replace the cached Page head, so that stale metadata is never published.
23. As a future maintainer, I want the existing content-keyed Page head cache behavior left unchanged by this work, so that it is not redesigned twice.
24. As a future maintainer, I want `DocumentHead` to remain the Effect service and runtime boundary over `localizedHeads`, so that ADR-0003's service and projection split stays intact.
25. As a future maintainer, I want `DocumentHead` to keep exposing state, root, and page over an explicit match-chain input, so that callers need no new parameter or identity token.
26. As a route author, I want root head, route head, and response headers to keep using the existing adapter interface, so that no route callback changes.
27. As a route author, I want the isomorphic run helper and managed runtimes to keep their existing `DocumentHead` requirement, so that no layer or environment wiring changes.
28. As a reviewer, I want tests that pinned match-chain identity, deferred cached reads, and one fallback resolution per match chain replaced with behavior tests for equal outputs and retried failures, so that tests describe the remaining contract.
29. As a reviewer, I want a test proving repeated and concurrent successful calls resolve the dictionary once, so that the shared Localizer cache remains guarded.
30. As a reviewer, I want a test proving a failed Localizer resolution falls back to source no-index metadata and retries on a later call, so that fail-closed and retry behavior remain guarded.
31. As a reviewer, I want the existing localized-heads content-key tests kept unchanged, so that explicit head cache keys remain covered at their domain seam.
32. As a reviewer, I want the existing route-surface head and headers tests kept unchanged, so that rendered metadata and response headers remain covered end to end.
33. As a developer, I want no new test harness or seam introduced, so that the existing service, domain, and route-surface seams remain sufficient.
34. As the site owner, I want no new dependency, translated string, data schema, route, runtime layer, or configuration change, so that this refactor has no product-side cost.
35. As a reviewer, I want no ADR or `GLOSSARY.md` change, so that documentation reflects that ADR-0003 already covers the service boundary and no domain term changed.
36. As a developer, I want typecheck, lint, and the full test suite green after the change, so that the simplified resolution path is verified before commit.

## Implementation Decisions

### `DocumentHead` resolution

- Delete the per-match-chain resolution cache and its serializing semaphore from the `DocumentHead` service.
- Keep the `DocumentHead` service, its layer, its managed-runtime wiring, and its public operations for route state, root head, and page head.
- Derive `RouteMatchState` from the supplied match chain on every call using the existing pure route-match projection; never key a cache by match-chain identity.
- Keep the existing per-language success-only Localizer cache: a successful resolution lives for the runtime, concurrent first evaluations share one load, and a failed resolution is never retained.
- Keep the failure path: catch `LocalizerResolutionError`, log a warning, use the Source language Localizer, and force the route state to non-indexable. Each callback that hits a failure retries because failures are not cached.
- Keep the Source language path dictionary-free and the existing route-state fail-closed indexing rules unchanged.
- Preserve the `DocumentHead` operation shapes: route state and root head take the match chain; page head takes page content, its Page address, and the match chain. No route callback, adapter, or runtime helper signature changes.

  **Superseded (2027-01-01):** The [route-page-facts spec](../route-page-facts/spec.md) supersedes every statement in this spec that route callbacks keep their interface or that the `DocumentHead` page interface stays unchanged — including the Solution claim that route head callbacks keep their current interface, User story 26, the `DocumentHead` operation-shape claim above, and the Out of Scope exclusion of route callback changes. Page route head callbacks become match-chain-only and no longer narrow loader data or choose addresses, and `DocumentHead.page` takes the match chain instead of page content, its Page address, and the match chain, deriving route facts once per call through the pure module. The no-cache decision, success-only Localizer cache, content-keyed Page head cache, and other decisions remain as recorded.

### Head cache ownership

- `localizedHeads` remains the single owner of built Root heads and Page heads, one closure per Localizer.
- The Root head default and Not-found fallback caches stay as they are.
- The Page head cache stays keyed by page type plus the canonical and Twin URLs from the Page address, stores the page content beside the head, and reuses the head only when content is value-equal via Effect `Equal`; otherwise it replaces the entry. The cache uses an Effect `HashMap`.
- `DocumentHead` selects the localized heads for the route state's language and composes route state, root head, and page head over them; it owns no second head cache.
- No overview-specific content-identity comparison or content-array weak map is reintroduced.

### Boundaries and conventions

- Keep the existing feature layers and module roles per ADR-0009; add no file or abstraction.
- Keep the service for effectful Localizer orchestration and pure projections for head construction per ADR-0003; no service or context tag is added or removed.
- Use Effect modules for value operations in edited code per ADR-0008.
- No ADR, `GLOSSARY.md`, route, loader, Data, Discovery, translation, dependency, or runtime-layer change.
- This narrows the original architecture-report candidate to the remaining identity cache; the publication retirement and the content-keyed Page head cache are already settled and are not reopened.

## Testing Decisions

- **What makes a good test:** assert observable behavior at existing seams — equal state and head output for equal inputs, shared dictionary resolution on success, fail-closed no-index fallback and retry on failure — without pinning cache internals, object identity except where sharing is the behavior, or lock mechanics.
- **`DocumentHead` service seam:** rewrite the tests that currently pin same-reference route state, deferred cached-effect execution, one fallback resolution per match chain, and concurrent fallback resolution per match chain. Replace them with tests that repeated and fresh match chains with equal content yield equal route state and head output, that repeated and concurrent successful calls share one Localizer resolution and reuse immutable heads, that a failed Localizer resolution yields source-copy no-index metadata and headers, and that a later call retries the failed resolution. Keep the Source language bypass test. Prior art: the existing document-head service Effect tests.
- **`localizedHeads` domain seam:** keep the existing Root head, fail-closed route head, loader-less layout, content-keyed overview reuse/rebuild, and alternate-address tests unchanged. They already cover the explicit head cache contract.
- **Route-surface seam:** keep the existing rendered page metadata and response headers tests unchanged, including indexable and no-index cases. They prove the routing and header contract end to end.
- **No new harness:** no component, runtime, benchmark, or cache-unit test harness is introduced.
- **Verification:** typecheck, lint, and the full test suite must be green.

## Out of Scope

- Reopening the publication retirement or reintroducing a publication memo.
- Changing the `localizedHeads` key structure, content equality rule, Root head caching, or Page head cache mechanism.
- Removing, renaming, or relocating the `DocumentHead` service, or changing its managed-runtime layers or effect environment.
- Merging `localizedHeads` into `DocumentHead` or creating a new cache module or service.
- Changing route match-chain parsing, fail-closed indexing rules, not-found handling, or Locale negotiation.
- Changing route callbacks, loaders, Data reads, Discovery documents, Twins, translations, dependencies, or runtime configuration.
- Changing ADRs or `GLOSSARY.md`.
- Revisiting other architecture candidates such as the Embla rail module, Typewriter work, or screenshot wrappers.

## Further Notes

- This spec comes from the architecture review candidate “Make the Page head cache's identity contract explicit”, after the previous retirement spec already gave `localizedHeads` explicit content-based keys. The candidate is therefore narrowed to the remaining hidden identity contract in `DocumentHead`.
- Accepting per-callback retry of a failed dictionary resolution is the deliberate trade-off for deleting the match-chain cache: the failure path is rare, still fails closed, and no longer needs a retained cached effect keyed by match-chain identity. The success path still resolves each language's dictionary once.
- Success sharing relies on the existing success-only cache joining concurrent evaluations and retaining only successful exits; no new memoization layer is added.
