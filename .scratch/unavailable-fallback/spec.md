# Unavailable fallback: one owner across Surfaces

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

When required content cannot be loaded, an **Unavailable fallback** is published across the site's **Surfaces**. Today that concept has no single owner. The **Negotiated HTML** side works through a request-scoped handshake: the page loader marks a `Request` in a `WeakSet` when a required read fails, and the Start middleware later consumes that mark to re-wrap the router's error response as a 503. The HTML **Page head** fallback is built separately by the document-head module from any missing or non-indexable page, and its copy lives in shared site constants. **Machine document** recovery takes another route entirely: the Machine-document response cache catches the same required-data failure, constructs an unavailable outcome from family-supplied literals, and caches the prepared responder alongside not-found envelopes. Fallback bodies and copy are spread across the Twin, sitemap, AI index, document-head, and HTML fallback modules.

From the site owner's perspective, Surface responses, metadata, and status codes are correct today. The cost is maintainability and testability: understanding one glossary concept requires tracing loader, middleware, response cache, and several content modules; fallback outcome vocabulary leaks across the cache and family seams; the HTML lifecycle test must manually compose `track` and `apply`; and the request handshake hides behavior that has to stay isolated per request and consumed exactly once. Changing the fallback contract means editing several modules that can disagree.

## Solution

Give the **Unavailable fallback** one glossary-named owner across **Negotiated HTML** and **Machine document** Surfaces: a new `unavailable-fallback` feature with pure domain builders for the fallback outcome and a single Effect module for the stateful work.

The pure domain builders own the fallback outcome contract: the localized unavailable **Page head** projection (title, description, no-index directive, and canonical link from the route's **Page address**), the 503 HTML response envelope and headers, and recognition of the required-data failure. The Effect module owns request-scoped HTML failure tracking and Machine-document recovery. It exports both HTML entry seams — the server loader wrapper and the Start request middleware — so page loading and Start wiring no longer compose tracking and application themselves, while the request-scoped handshake stays an internal detail.

`DocumentHead` keeps deciding *when* a route has no publishable page (the existing fail-closed missing or non-indexable condition) and delegates the unavailable **Page head** projection to the fallback owner. For **Machine document**s, the fallback module constructs the unavailable outcome and responder from the Surface's fallback body and existing document identity, so the Twin and Discovery families no longer construct unavailable outcomes themselves. The Machine-document response envelope stays owned by the shared Machine-document response builder, and the prepared recovery responder cache stays in the Machine-document cache, which depends on the fallback module for the recovery decision. Each Surface keeps its own fallback body, the router's rendered error body remains the HTML fallback body, and every visible response, header, metadata output, status, and log stays unchanged.

## User Stories

1. As a future maintainer, I want one glossary-named **Unavailable fallback** module to own the fallback outcome across **Negotiated HTML** and **Machine document** **Surfaces**, so that understanding a fallback does not require tracing a loader, a middleware, a response cache, and several content modules.
2. As a future maintainer, I want the pure fallback outcome projections — unavailable **Page head**, 503 envelope and headers, and required-data failure recognition — in pure domain builders, so that they are testable without an Effect runtime and match ADR-0003's service/projection split.
3. As a future maintainer, I want one Effect module to own the stateful fallback work — request-scoped HTML tracking and Machine-document recovery — so that the effectful seam has one home.
4. As a future maintainer, I want the request-scoped HTML handshake to stay an internal implementation detail, so that page loaders and Start wiring never touch request markers, HTML content-type checks, or response re-wrapping.
5. As a future maintainer, I want the fallback module to own both HTML entry seams — the server page-loader wrapper and the Start request middleware — so that those call sites only invoke the module and do not coordinate `track` and `apply`.
6. As a future maintainer, I want only `RequiredDataError` to mark a request as unavailable, so that unrelated loader and not-found failures keep their own status and headers.
7. As a future maintainer, I want request tracking to remain isolated per `Request` and consumed exactly once, so that concurrent requests and replays cannot leak an unavailable status.
8. As a future maintainer, I want the loader failure still logged before the error is returned and before the request is marked, even if logging fails, so that failure visibility and marking behavior remain unchanged.
9. As a future maintainer, I want only router-rendered HTML responses to receive the 503 envelope, so that non-HTML and non-router responses pass through untouched.
10. As a future maintainer, I want a marked HTML response to keep its existing body, Content-Type, Content-Language, Vary, Link, Content-Signal, and security headers while gaining the unavailable status, no-store, no-index, and retry headers, so that the 503 response contract stays identical.
11. As a future maintainer, I want the unavailable **Page head** projection owned by the fallback module, so that the glossary's "response or head" has a single owner.
12. As a future maintainer, I want `DocumentHead` to keep deciding when a route has no publishable page and delegate only the unavailable **Page head** projection, so that route-owned **Page head** publication stays intact while fallback copy and structure have one owner.
13. As a future maintainer, I want the unavailable **Page head** trigger to remain the current fail-closed missing-content or non-indexable condition, so that route metadata behavior does not change.
14. As a future maintainer, I want the unavailable fallback copy to live with the unavailable **Page head** projection, so that fallback copy has one home and is not left in shared site constants.
15. As a visitor or crawler, I want a page whose required content is unavailable to keep its route's own canonical URL, localized unavailable title and description, no-index directive, and no structured data, so that fallback metadata behavior stays unchanged.
16. As a visitor, I want the router's rendered error response body to remain the HTML fallback body, so that no new error page UI or translated body copy is introduced.
17. As a future maintainer, I want shared **Page head** primitives to live in shared domain vocabulary, so that both the document-head module and the fallback module can use them without a feature-level cycle.
18. As a future maintainer, I want the fallback module to construct the unavailable **Machine document** outcome and responder from a Surface's fallback body and existing document identity, so that Twin and Discovery families no longer restate unavailable outcome vocabulary.
19. As a future maintainer, I want each **Machine document** family to keep supplying only its own fallback body and existing document identity, so that fallback content stays beside the **Surface** builder that owns it.
20. As a future maintainer, I want the Machine-document response envelope to stay owned by the shared Machine-document response builder, so that status mapping, headers, content types, links, conditional requests, and `HEAD` behavior stay in one place.
21. As a future maintainer, I want the Machine-document cache to keep owning the prepared recovery responder cache, so that repeated recovery does not re-read or re-encode fallback content and not-found envelopes stay bounded with unavailable ones.
22. As a future maintainer, I want the Machine-document cache to depend on the fallback module for the recovery decision, so that the owner is the only module deciding when a required-data failure becomes an unavailable fallback.
23. As a future maintainer, I want a failed Machine-document build to remain retryable while successful fallbacks are reused per runtime, so that recovery caching semantics stay unchanged.
24. As a future maintainer, I want the old HTML-only fallback feature deleted once the new feature owns HTML tracking and the unavailable **Page head**, so that no parallel fallback module remains.
25. As a route author, I want route callbacks, loaders, and head inputs to keep their current shapes, so that no route needs to change.
26. As a future maintainer, I want the runtime layer wiring to provide the fallback module once and the Machine-document cache layer to require it, so that production and test compositions resolve the same dependencies.
27. As a visitor or crawler, I want every **Negotiated HTML** response, **Machine document** response, **Twin**, **Discovery document**, and **AI index** fallback body to remain byte-for-byte behaviorally equivalent, so that this deepening is invisible on every **Surface**.
28. As a reviewer, I want pure domain tests for the unavailable **Page head** projection, 503 envelope and headers, and required-data failure recognition, so that the fallback outcome contract is pinned without an Effect runtime.
29. As a reviewer, I want Effect module tests for HTML request isolation, consume-once marking, only-required-data-failure marking, only-HTML application, logging, and the 503 envelope, so that the HTML lifecycle contract is pinned at the module seam.
30. As a reviewer, I want module tests for Machine-document fallback construction from a Surface fallback body and identity, so that the fallback owner's Machine-document interface is covered directly.
31. As a reviewer, I want the route integration test to keep its falling-page metadata, headers, status, and body assertions while driving the fallback module's response seam instead of re-implementing middleware wiring, so that the end-to-end HTML behavior stays protected without a new harness.
32. As a reviewer, I want existing document-head, Machine-document cache, Machine-document response, Twin, and Discovery tests to keep their behavior assertions with only import and layer-wiring updates, so that existing **Surface** contracts remain covered.
33. As a reviewer, I want no new component, middleware, runtime, or browser test harness introduced, so that the existing domain, Effect module, and route integration seams remain sufficient.
34. As a future maintainer, I want ADR-0003 amended in place with the new module name and expanded fallback responsibility, so that the service enumeration matches the code.
35. As a future maintainer, I want ADR-0005 amended in place to record shared fallback outcome and recovery ownership while family document lifecycle and body ownership stay unchanged, so that the decision record matches the code without reopening the family split.
36. As a future maintainer, I want the **Unavailable fallback** glossary term to say it is emitted for a **Surface** and that an HTML fallback head preserves the route's own canonical URL, so that the vocabulary covers both Surface families.
37. As a site owner, I want no new dependency, translated string, data schema, route, runtime configuration, cache capacity, or **Surface** output to change, so that this work has no product-side cost.
38. As a future maintainer, I want Machine-document lifecycle and body ownership reconciliation left separate from this change, so that this deepening does not fold in another architecture candidate.
39. As a future maintainer, I want every edited and new module to follow Effect module conventions for value operations, so that ADR-0008 remains respected.
40. As a developer, I want typecheck, lint, and the full test suite green after each slice, so that the deepening is verified incrementally before commit.

## Implementation Decisions

### Vocabulary and placement

- The deepened module is named **Unavailable fallback** (`unavailable-fallback`) and lives as a feature with pure domain builders, one Effect module, and a thin TanStack request-middleware adapter. The previous HTML-only fallback feature is deleted once the new module owns the HTML lifecycle.
- **Unavailable fallback** is emitted for a **Surface**; an HTML fallback head preserves the route's own canonical URL. No new glossary term is introduced.
- Shared **Page head** primitives (`PageHead`, `MetaTag`, and the identity-meta builder) move to shared domain vocabulary, because both the document-head module and the fallback module read them with the same meaning. `UNAVAILABLE_COPY` moves into the fallback domain beside the unavailable **Page head** projection.

### Pure fallback domain

- The pure domain owns the unavailable **Page head** projection for a localized **Page address**: branded unavailable title, unavailable description, no-index directive, and the canonical link, with no structured-data graph.
- The pure domain owns the 503 HTML response envelope: it keeps the existing response body and headers, adds the unavailable status, status text, and the no-store, no-index, and retry headers, and leaves non-HTML responses untouched.
- The pure domain owns required-data failure recognition so both HTML tracking and Machine-document recovery share one predicate.

### Effect module and HTML lifecycle

- One Effect module owns the stateful fallback work: request-scoped HTML tracking, the HTML response finalizer, and Machine-document recovery. The request-scoped marker remains an internal detail; no module-global mutable cache or ambient lookup is introduced.
- The module owns both HTML entry seams: a server page-loader wrapper that tracks required-data failures for a request, and a Start request middleware that runs after the router response and applies the unavailable envelope only to router-rendered HTML responses. Page-loading and Start wiring call the module and no longer compose tracking and application themselves.
- Behavior stays identical: only `RequiredDataError` marks a request; the mark is isolated per `Request` and consumed once; the failure is logged even if logging fails; only HTML responses are re-wrapped; status, status text, headers, and body-preservation match the current contract.
- `DocumentHead` keeps the unavailable **Page head** trigger (missing page content or a non-indexable route state) and delegates the head projection to the pure fallback domain builder.
- No dedicated HTML fallback body is introduced; the router's rendered error response body remains the fallback body.

### Machine-document recovery

- The fallback module constructs the unavailable **Machine document** outcome and responder from a **Surface**'s fallback body and existing document identity. Twin and Discovery families supply only fallback body text and their existing identity; they do not construct unavailable outcome literals.
- The shared Machine-document response builder keeps owning the Machine-document response envelope, including outcome status mapping, headers, content type, links, conditional requests, and `HEAD` behavior. The fallback module delegates response preparation to it.
- The Machine-document cache keeps the prepared recovery responder cache, including capacity, eviction, and reuse behavior; it depends on the fallback module for the recovery decision and fallback outcome construction. Failed builds remain retryable; successful fallback responders are reused per runtime.
- Family modules keep ownership of their document lifecycle and fallback body content.

### Runtime wiring and records

- The runtime layer provides the fallback module once; the Machine-document cache layer requires it; test layers provide it wherever the cache or HTML lifecycle is exercised.
- ADR-0003 is amended in place to record the new module name and expanded fallback responsibility.
- ADR-0005 is amended in place to record shared fallback outcome and recovery ownership while family document lifecycle and body ownership remain unchanged; Machine-document lifecycle reconciliation remains a separate concern.
- No new dependency, translated copy, data schema, route, runtime configuration, or cache capacity is introduced. Value operations in edited and new code follow ADR-0008.

## Testing Decisions

- **What makes a good test:** assert observable behavior at the module's interface — fallback outcome metadata, headers, status, body preservation, request isolation, consume-once behavior, logging, and recovery construction — without pinning internal marker structures, cache implementation details, or middleware composition.
- **Unavailable-fallback pure domain seam:** new domain tests cover the unavailable **Page head** projection (branded title, description, no-index directive, canonical link, no structured data), the 503 HTML envelope and headers, pass-through of unmarked/non-HTML responses, and required-data failure recognition. Prior art: existing document-head domain tests and HTTP header tests.
- **Unavailable-fallback Effect module seam:** the existing HTML fallback service tests move to the new feature's module seam and cover request isolation, consume-once marking, only-`RequiredDataError` marking, only-HTML application, logging behavior, and the exact 503 envelope. Add module-level recovery tests with a Surface fallback body and identity, asserting the constructed unavailable outcome and responder reuse semantics where observable.
- **Route integration seam:** the existing HTML unavailable-fallback route test keeps its head, headers, status, and body assertions, but drives the fallback module's response seam instead of manually composing tracking and application. No new Start middleware harness is introduced.
- **Existing Surface seams:** document-head localized-head tests, Machine-document cache tests, Machine-document response tests, Twin tests, and Discovery-document tests keep their behavior assertions, updating only imports and layer wiring where the new Effect module is required.
- **No new harness:** no component, middleware, runtime, browser, or cache-internals test harness is introduced.
- **Verification:** typecheck, lint, and the full test suite must be green after every slice.

## Out of Scope

- Introducing a new dedicated HTML unavailable page body, error view, or translated body copy.
- Changing the trigger condition for the unavailable **Page head** or tying it to the required-data failure marker; the existing fail-closed missing-content and non-indexable condition remains.
- Moving Machine-document fallback bodies (Twin Markdown, sitemap XML, AI index text) into the fallback module.
- Reconciling Machine-document lifecycle ownership or family lifecycles with ADR-0005 beyond the fallback recovery exception; that remains a separate architecture candidate.
- Changing recovery responder cache capacity, eviction, key format, conditional/HEAD semantics, or Machine-document response envelope behavior.
- Changing **Page read** declarations, data loading, RPC, routes, loaders, translations, dependencies, or runtime configuration.
- Removing, renaming, or splitting the `DocumentHead`, `MachineDocumentCache`, `TwinDocuments`, or `DiscoveryDocuments` modules.
- Revisiting other architecture candidates such as the Typewriter replay seam, Embla rail module, route content contract, shallow modals feature, or view-transition contract.

## Further Notes

- This spec comes from the architecture review candidate "Give the Unavailable fallback one owner", refined through the grilling rounds that settled Surface scope, head ownership, the internal HTML handshake, no new HTML body, feature placement, runtime shape, Machine-document outcome construction, recovery cache ownership, and ADR records.
- The deliberate trade-off is keeping the router-rendered HTML body and Surface-specific Machine fallback bodies outside the owner: the module owns the fallback outcome contract and recovery decision, while each **Surface** keeps the content it publishes.
- The existing unavailable **Page head** trigger is broader than the 503 response trigger; this spec preserves both behaviors rather than aligning them.
- The glossary definition for **Unavailable fallback** has been sharpened to cover any **Surface** while preserving the HTML canonical-URL guarantee.
