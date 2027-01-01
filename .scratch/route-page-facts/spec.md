# Collapse the duplicate route content contract into route page facts

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

A route's published content and indexability are described in three places. The document-head domain has a standalone TypeScript **Page** content union used by **Page head** construction and **Structured-data graphs**. The route-match projection has a separate shallow schema that restates the same **Page type** discriminators and fields only to authorize indexing. Each route file narrows its loader data into the content union and chooses its own **Page address**. On top of that, the match chain is decoded again for the **Root head**, the **Page head**, and the `Negotiated HTML` response headers, so the language, not-found, and indexability decisions are derived separately for each callback.

From the site owner's perspective, rendered **Page heads**, structured data, and response headers are correct today. The cost is maintainability and confidence: the same contract has to be kept in sync across a union, a parallel schema, route-local narrowing, and route-local address choice; a type test exists only to catch the union and schema drifting apart; and route facts are derived repeatedly from the same match chain. Changing a **Page type**, its content fields, its address convention, or its indexing rule means editing several modules that can disagree.

## Solution

Give route-to-page facts one pure owner: a new `route-page-facts` module in the document-head domain that absorbs both the **Page** content contract and the route-match projection, deleting the two old modules and the old route-match export.

The module owns one Schema-backed **Page** content contract. Its Type is the rich typed content that **Page head** construction and **Structured-data graphs** consume; its decode is the shallow fail-closed identity check — **Page type** discriminators, list shapes, **Experience** slug grammar, and requested-slug agreement — built with preserving predicate schemas so list entries are not read and object references stay intact. The standalone TypeScript union and the parallel shallow loader-data schema both disappear.

The match-chain contract widens with the leaf route's identity (`routeId`, `fullPath`) and params. A pure route-facts derivation reads the match chain once to produce the match state (language fallback and supported check, not-found flags, all-success chain, fail-closed indexable decision) plus an optional recognized route page: its **Page address** whenever the route family is recognized — using the existing page-family constructors, with the fallback canonical derived from route identity when content is missing or malformed — and decoded content when the leaf decodes.

Page route head callbacks become match-chain-only and no longer narrow loader data or choose addresses. The `DocumentHead` service keeps its Localizer resolution, success-only cache, failure logging, and head policy, and composes heads over route facts derived once per call. Root response headers keep going through the `DocumentHead` state path so a failed dictionary resolution still suppresses both head and header indexing together. `localizedHeads`, its content-keyed head cache, and the **Unavailable fallback** **Page head** stay unchanged.

No cache is introduced: each callback derives facts once through the same pure module, preserving the no-hidden-match-chain-cache decision and accepting per-callback derivation. Fail-closed indexing rules, route head and header output, loaders, and translations stay behaviorally identical. ADR-0007 is amended in place to record route facts choosing the **Page address** while page-family constructors stay the path-convention owners, and the `page-head-cache-identity` spec receives a dated superseding note where it said route callbacks and the `DocumentHead` page interface stay unchanged. The glossary is unchanged.

## User Stories

1. As a future maintainer, I want one pure route-page-facts module to own the route-to-page contract, so that **Page** content, **Page address**, and match-derived state have a single home.
2. As a future maintainer, I want the route-page-facts module in the document-head domain, so that no new feature folder, service, layer, or file layout is introduced.
3. As a future maintainer, I want the route-page-facts module to absorb the existing page-content contract and route-match projection, so that both old modules and the old route-match export can be deleted rather than kept as parallel names.
4. As a future maintainer, I want one Schema-backed **Page** content contract, so that the rich typed content and the runtime identity check can never drift apart again.
5. As a future maintainer, I want the content contract's Type to be the typed **Page** content that **Page head** construction and **Structured-data graphs** consume, so that downstream modules keep their rich typing.
6. As a future maintainer, I want the content contract's decode to perform the existing shallow fail-closed identity check, so that unrecognized or malformed route data cannot authorize indexing.
7. As a future maintainer, I want the decode to preserve list and object references and not read list entries, so that the existing zero-entry-read indexing guarantee survives the contract collapse.
8. As a future maintainer, I want the standalone TypeScript **Page** content union deleted, so that there is no second content description.
9. As a future maintainer, I want the parallel shallow loader-data schema deleted, so that there is no second runtime content description.
10. As a future maintainer, I want the match chain contract widened with leaf route identity (`routeId`, `fullPath`) and params, so that route facts can recognize the route family even when loader content is missing or malformed.
11. As a future maintainer, I want one pure route-facts derivation to take the match chain and return the match-derived state, so that every callback derives route facts through the same interface.
12. As a future maintainer, I want the match-derived state to keep the existing language selection — supported root language otherwise the fallback language — so that locale negotiation behavior is unchanged.
13. As a future maintainer, I want the match-derived state to keep the existing not-found detection for both the public status and the router-private flag, so that not-found behavior is unchanged.
14. As a future maintainer, I want the match-derived state to keep the existing all-success chain requirement and root-only chain rejection, so that only a valid leaf can be indexable.
15. As a future maintainer, I want the fail-closed identity check to keep requiring a recognizable **Page** leaf, static list shapes, valid **Experience** slug grammar, and requested-slug agreement, so that every indexing rule is preserved exactly.
16. As a future maintainer, I want route facts to include the **Page address** whenever the route family is recognized, so that the **Page head** and **Unavailable fallback** **Page head** always have the route's canonical address.
17. As a future maintainer, I want route facts to choose the address through the existing page-family constructors — static addresses for home, education, and contact, and the **Experience** address from its slug and params — so that path conventions stay owned by the page families per ADR-0007.
18. As a future maintainer, I want no new path-keyed address table, so that ADR-0007's rejected option is not reintroduced.
19. As a future maintainer, I want the fallback canonical for missing or malformed content derived from route identity, so that an unavailable **Page head** still preserves the route's own canonical URL.
20. As a future maintainer, I want route facts to include decoded content only when the leaf decodes, so that presence of content and recognized route family remain distinct facts.
21. As a future maintainer, I want route facts to return state plus an optional recognized route page, so that `DocumentHead` keeps deciding the head policy rather than route facts collapsing it.
22. As a future maintainer, I want no cache introduced and no match-chain identity used as a key, so that the `page-head-cache-identity` decision stays intact.
23. As a future maintainer, I want each callback to derive facts once through the same pure module, so that the single owner provides locality without a hidden sharing contract.
24. As a route author, I want page route head callbacks to be match-chain-only, so that routes no longer narrow loader data or choose a **Page address**.
25. As a route author, I want the root head and page head callbacks to keep using the existing isomorphic run helper, so that no new adapter, runtime, or environment wiring is introduced.
26. As a route author, I want the root response headers to keep the existing state path through `DocumentHead`, so that no second header resolution path appears.
27. As a future maintainer, I want `DocumentHead.state`, `.root`, and `.page` to take the match chain, so that page heads no longer take separately narrowed content and address inputs.
28. As a future maintainer, I want `DocumentHead` to derive route facts once per call, so that localizer resolution and head composition use one consistent set of facts.
29. As a future maintainer, I want `DocumentHead` to keep resolving the Localizer and keep its success-only cache, so that successful dictionary resolution stays shared and failures stay retryable.
30. As a future maintainer, I want a failed Localizer resolution to keep logging a warning, use source copy, and force the resolved state non-indexable, so that heads and response headers degrade together as they do today.
31. As a future maintainer, I want `DocumentHead` to keep the head trigger policy: not-found → empty route head; missing content, non-indexable state, or Localizer failure → unavailable **Page head** with the route canonical; indexable content → full **Page head**, so that no head behavior moves out of the head module.
32. As a future maintainer, I want `localizedHeads` and its content-keyed **Page head** cache unchanged, so that head reuse, rebuild on content or address change, and Root head caching stay as settled.
33. As a future maintainer, I want the **Unavailable fallback** **Page head** projection unchanged, so that the fallback copy, no-index directive, canonical link, and absence of structured data stay identical.
34. As a visitor or crawler, I want successful **Page** metadata, canonical and **Twin** links, **Structured-data graphs**, and response headers to remain unchanged, so that no rendered output changes on any **Surface**.
35. As a visitor or crawler, I want not-found, unavailable, and non-indexable behavior to remain unchanged in both metadata and headers, so that fail-closed behavior stays consistent.
36. As a visitor or crawler, I want the root head's conservative metadata and not-found fallback to remain unchanged, so that the **Document head** shell behavior stays intact.
37. As a visitor or crawler, I want **Negotiated HTML** response headers to keep their language, indexable, caches, and security values, so that response behavior is untouched.
38. As a route author, I want loaders, **Page read** data, components, and rendering to stay unchanged, so that this refactor is invisible to route implementation and visitors.
39. As a reviewer, I want the existing fail-closed route-match tests moved to the route-page-facts domain seam and extended for the unified content contract, address derivation, fallback canonical, and optional content facts, so that the collapsed contract is exercised at its interface.
40. As a reviewer, I want existing `DocumentHead` service tests kept with updated match-chain call shapes and covering the page-head branches over derived facts, so that Localizer caching, failure fallback, and head policy stay protected.
41. As a reviewer, I want existing `localizedHeads` domain tests kept unchanged, so that the explicit head cache contract remains guarded.
42. As a reviewer, I want existing route-surface metadata and header tests kept with their assertions unchanged, so that the new route callbacks and header path are verified end to end.
43. As a reviewer, I want no new test harness, component, runtime, or cache-internals harness introduced, so that existing domain, service, and route-surface seams remain sufficient.
44. As a future maintainer, I want ADR-0007 amended in place with a dated amendment recording that route facts chooses the **Page address** and fallback canonical while page-family constructors stay the path-convention owners, so that the decision record matches the implementation.
45. As a future maintainer, I want the `page-head-cache-identity` spec to receive a dated superseding note where it said route callbacks and the `DocumentHead` page interface stay unchanged, so that its other decisions stay recorded without contradicting the new seam.
46. As a future maintainer, I want the glossary left unchanged, so that **Page type**, **Page address**, **Page head**, and **Unavailable fallback** remain the source of truth and no internal module name becomes vocabulary.
47. As a site owner, I want no new dependency, translated string, data read, route, runtime layer, configuration, or **Surface** output change, so that this work has no product-side cost.
48. As a future maintainer, I want edited and new code to follow Effect module conventions for value operations and the feature-folder layout, so that ADR-0008 and ADR-0009 remain respected.
49. As a developer, I want typecheck, lint, and the full test suite green after every slice, so that the deepening is verified incrementally before commit.

## Implementation Decisions

### Module ownership and placement

- A new pure `route-page-facts` module lives in the document-head domain and absorbs both the current **Page** content contract and the current route-match projection. Both old modules and the old route-match export are deleted; no thin re-exports keep the duplicate names alive.
- The module is pure domain code: no `Context.Service`, no Layer, no new runtime boundary, and no new feature folder. `DocumentHead` remains the Effect service that resolves the Localizer and composes heads over route facts.
- Route head callbacks keep using the existing isomorphic run helper; no new adapter, runtime, or environment wiring is introduced.

### Match-chain contract

- The match-chain contract widens with the leaf route's identity fields (`routeId`, `fullPath`) and params, which TanStack's route matches already supply. Tests and callers construct match chains with route identity where the facts require it.
- Root language decoding, not-found detection, all-success chain requirement, root-only chain rejection, and fail-closed indexable identity check keep their existing rules unchanged.
- The match chain remains an untrusted boundary: shallow decoding authorizes indexing, and missing or malformed values fail closed.

### Unified Page content contract

- One Schema-backed **Page** content contract replaces the standalone TypeScript union and the parallel shallow loader-data schema.
- Its Type is the rich typed content consumed by **Page head** construction and **Structured-data graphs**: overview with employment and portfolio lists, education with the education list, contact, and **Experience** with the **Experience** content.
- Its decode performs the shallow fail-closed identity check: **Page type** discriminators, list shapes (overview employment and portfolio, education list), **Experience** slug grammar, and requested-slug agreement. It uses preserving predicate schemas for lists and content objects so list entries are not read and references are not copied.
- It does not become a full validator of list entries or **Experience** content; the shallow identity contract is the existing rule, and indexing cost and entry-read behavior stay unchanged.
- The existing type-level content contract coverage moves to the new match-chain input and content/address pairing; the old union-versus-schema compatibility test no longer exists because the parallel forms do.

### Route page facts derivation

- A pure route-facts derivation takes the match chain and returns the match-derived state plus an optional recognized route page.
- The route page carries the **Page address** whenever the route family is recognized: home, education, and contact through the existing static page address constructors, and **Experience** through its slug and params using the existing Experience address constructor. No path-keyed address table is introduced; page-family constructors remain the path-convention owners per ADR-0007.
- When leaf content is missing or malformed, the recognized route family still yields the route's fallback canonical from route identity so the **Unavailable fallback** **Page head** preserves the route's own canonical URL.
- The route page carries decoded content only when the leaf decodes. Facts keep state, address presence, and content presence distinct; they do not decide the head fallback branch.
- No cache is introduced, and no match-chain reference or identity is used as a key. Each callback derives facts once through the same pure module; per-callback derivation is accepted.

### DocumentHead and route seams

- `DocumentHead.state`, `.root`, and `.page` take the match chain. The page operation no longer takes separately narrowed content and address inputs; it reads the route page from the derived facts.
- Each `DocumentHead` operation derives route facts once per call through the pure module, then resolves the Localizer as today. The success-only Localizer cache, concurrent success sharing, failure logging, source-copy fallback, forced non-indexable failure state, and per-callback retry stay unchanged.
- `DocumentHead` keeps the head trigger policy: not-found returns the empty route head; missing content, non-indexable resolved state, or Localizer failure returns the unavailable **Page head** with the route canonical; indexable content returns the full **Page head**.
- `localizedHeads`, its Root head and not-found caches, its content-keyed **Page head** cache, equality rule, and alternate-address behavior stay unchanged.
- The **Unavailable fallback** domain owns the unavailable **Page head** projection and stays unchanged.
- Page route head callbacks become match-chain-only and call the existing run helper; root head keeps its match-chain call. Routes no longer narrow loader data, choose addresses, or import page address helpers for head callbacks.
- Root response headers keep using the existing route-state path through `DocumentHead`, so a failed dictionary resolution still forces `indexable: false` in headers and heads together. No second header path is added.

### Records and conventions

- ADR-0007 receives a dated in-place amendment recording that route facts owns choosing the **Page address** and fallback canonical while page-family constructors remain the path-convention owners. No new ADR is created.
- The `page-head-cache-identity` spec receives a dated superseding note where it said route callbacks and the `DocumentHead` page interface stay unchanged; its no-cache, success-only Localizer cache, content-keyed head cache, and other decisions remain recorded.
- `GLOSSARY.md` is unchanged: **Page type**, **Page address**, **Page head**, **Root head**, **Document head**, and **Unavailable fallback** already cover the concepts; `route-page-facts` is an internal module name, not a new domain term.
- No new dependency, translated string, data read, route, runtime configuration, registry setting, or **Surface** output is introduced. Edited and new code follows ADR-0008 and ADR-0009.

## Testing Decisions

- **What makes a good test:** assert observable behavior at the module interface — derived route facts, fail-closed indexability, address choice, content decode preservation, head output, and header decisions — without pinning schema internals, cache internals, object identity beyond the required reference preservation, or middleware/router mechanics.
- **Primary new seam — route page facts domain seam:** test the pure module directly. Move the existing fail-closed route-match tests here: root language fallback and supported-language check, `notFound` status and private flag, root-only and error/pending chains, recognizable **Page** leaf, static list shape checks without entry reads, **Experience** slug grammar and requested-slug agreement. Extend them for unified content contract decoding with preserved list/object references and zero entry reads; route-family recognition and **Page address** derivation for home, education, contact, and **Experience**; fallback canonical from route identity when content is missing or malformed; facts carrying state plus optional address/content; and updated type-level coverage for match-chain input and content/address pairing. Prior art: existing route-match tests and the existing content/head type tests.
- **`DocumentHead` service seam:** keep the existing behavior tests — equal output for equal and repeated match chains, Source-language bypass, shared successful Localizer resolution across repeated and concurrent calls, failed resolution fallback and retry, translation failure suppressing indexable metadata and headers — updating call shapes to match-chain-only page calls, and cover the page-head branches over derived facts: not-found, missing content, non-indexable state, and indexable content. Prior art: existing document-head service Effect tests.
- **`localizedHeads` domain seam:** keep the existing Root head, not-found, unavailable head, loader-less layout, content-keyed cache reuse/rebuild, and alternate-address tests unchanged.
- **Route-surface seam:** keep rendered page metadata, canonical and **Twin** links, **Structured-data graphs**, and response-header assertions unchanged across home, education, contact, **Experience**, not-found, and unavailable pages. They prove the match-chain-only route callbacks and header path end to end.
- **No new harness:** no component, browser, middleware, runtime, or cache-internals test harness is introduced.
- **Verification:** typecheck, lint, and the full test suite must be green after every slice.

## Out of Scope

- Reintroducing a per-match-chain cache, a match-chain identity contract, or any other shared per-navigation cache.
- Full schema validation that reads or copies list entries, or changes to the shallow fail-closed identity check and indexing policy.
- Changing **Page head** output, metadata, canonical or **Twin** links, **Structured-data graphs**, the Root head, not-found behavior, the **Unavailable fallback** **Page head**, or the content-keyed head cache.
- Changing `DocumentHead` Localizer resolution, its success-only cache, failure logging/fallback/retry, or the head trigger policy.
- Adding a new path-keyed address table or changing page-family path constructors.
- Changing route loaders, **Page read** data, RPC, translations, components, rendering, dependencies, runtime configuration, or response header values.
- Introducing a service, layer, feature folder, dependency, or file rename beyond the new route-page-facts module absorbing the two old modules.
- Amending any ADR other than ADR-0007, adding a glossary term, or revisiting other architecture candidates such as Machine-document lifecycle ownership, the modals feature, or the view-transition contract.

## Further Notes

- This spec comes from the architecture review candidate "Collapse the duplicate route content contract", refined through grilling rounds that settled module ownership, the no-cache decision, the single content contract, address ownership, behavior parity, route identity input, the route-head/`DocumentHead` interface, module consolidation, facts shape, and decision records.
- The report's "one match decode per navigation" bullet is deliberately relaxed to one owner and one derivation per callback: `page-head-cache-identity` removed the hidden match-chain cache on purpose, and reintroducing one would trade locality for an identity contract. The accepted cost is up to three small shallow decodes per navigation; correctness, fail-closed behavior, and retry semantics are unchanged.
- The deliberate trade-off is keeping the identity check shallow and reference-preserving rather than validating full content: it preserves indexing cost and existing behavior while collapsing the two contract descriptions into one Schema-backed source.
- The closed `page-head-cache-identity` decision and the new route facts seam do not conflict once the cache is not reintroduced; only its statement that route callbacks and the `DocumentHead` page interface stay unchanged is superseded.
