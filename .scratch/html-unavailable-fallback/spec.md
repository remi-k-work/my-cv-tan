# Negotiated HTML Unavailable fallback ownership

Status: ready-for-agent
Date: 2026-12-07
Scope: Deepen the Negotiated HTML Unavailable fallback into one feature-owned module while preserving its published behavior and Machine document lifecycles.

## Problem Statement

The glossary defines the **Unavailable fallback** as one concept, but its implementation is spread across a runtime marker in the data feature, a pure head projection in the document-head feature, and response downgrade logic invoked by the start middleware. A maintainer must navigate three areas to understand one fallback, and no test crosses the full production path to prove that the 503 status, HTTP headers, canonical URL, Page head, and structured-data suppression agree.

The published behavior itself is correct. The problem is locality: a change to what an unavailable **Negotiated HTML** response means can require coordinated edits in unrelated modules, while focused tests prove only separate halves of the contract.

## Solution

Create a dedicated **Unavailable fallback** module for **Negotiated HTML**. It owns the unavailable **Page head** projection and the existing request-marking and response-downgrade implementation. `routeHead` continues to decide when that fallback applies from route state, TanStack continues to render the error body, and the existing focused tests remain.

Add one route-level behavioral test that injects failure through the existing **Data** test adapter, then exercises the real loader, request marker, route heads, and start middleware with one `Request`. This test proves the complete fallback response at the highest existing seam.

The **Twin** and **Discovery document** lifecycles do not change. Their fallbacks are already owned by their family modules, and moving bodies without changing behavior would fail the deletion test.

## User Stories

1. As a maintainer, I want the **Unavailable fallback** to have one discoverable owner, so that I know where its policy lives when changing unavailable-page behavior.

2. As a maintainer, I want the unavailable **Page head** to live with the rest of the **Unavailable fallback** policy, so that its title, description, canonical URL, and indexing directive are edited together.

3. As a maintainer, I want request marking and response downgrade to remain in one runtime module, so that the 503 status and HTTP headers cannot drift apart.

4. As a maintainer, I want `routeHead` to retain selection of the unavailable head from route state, so that the fallback module defines what the fallback contains without taking over page-head orchestration.

5. As a route owner, I want current route definitions to keep calling the same head-building flow, so that this refactor does not rewrite every route.

6. As a visitor, I want an unavailable **Negotiated HTML** page to remain a 503 response, so that I can distinguish temporary unavailability from a missing page.

7. As a visitor, I want a failed page to preserve the route's canonical URL in its HTML head, so that the temporarily unavailable page is still identified as the intended page.

8. As a search engine, I want an unavailable **Negotiated HTML** response to retain `noindex` directives and non-cacheable headers, so that transient failures are not indexed or cached.

9. As a search engine, I want the HTTP robots directive and the HTML robots metadata to continue agreeing, so that they cannot publish contradictory crawl policy.

10. As an AI fetcher, I want a temporarily unavailable page to publish no **Structured-data graph**, so that stale claims are not attributed to the failed page.

11. As a maintainer, I want the unavailable **Page head** to keep using **Unavailable fallback** copy and the branded title, so that its user-facing identity does not change.

12. As a maintainer, I want the existing `RequiredDataError` classification to remain the only trigger for the HTML fallback, so that ordinary **Not-found fallback** and other failures keep their current status.

13. As a maintainer, I want the request-marking mechanism to keep using the same `Request` instance from loader through middleware, so that the fallback cannot silently fail to apply.

14. As a maintainer, I want the fallback marker to remain request-isolated and single-use, so that one request's failure cannot downgrade another request.

15. As a maintainer, I want the response downgrade to continue applying only to HTML responses, so that Machine documents and unrelated responses remain unaffected.

16. As a maintainer, I want the **Twin** lifecycle to remain with `TwinDocuments`, so that ADR-0005's family ownership and existing Machine document behavior are preserved.

17. As a maintainer, I want the **Discovery document** lifecycle to remain with `DiscoveryDocuments`, so that no shared Machine document runner or path registry is introduced.

18. As a maintainer, I want the **Not-found fallback** to remain unchanged, so that this work stays focused on temporary unavailability rather than reopening a separate fallback design.

19. As a maintainer, I want the shared identity-metadata helper to remain a neutral document-head projection, so that root identity, not-found identity, and unavailable identity can reuse it without duplication or circular dependencies.

20. As a test author, I want one route-level test that drives a real `RequiredDataError` through the production fallback path, so that the complete response contract is verified rather than inferred from separate focused tests.

21. As a test author, I want the integration test to assert status, headers, canonical URL, title, description, robots directives, and absence of structured data, so that it proves externally visible behavior rather than TanStack markup.

22. As a test author, I want the existing focused fallback and page-head tests to remain, so that a failure can still be localized to runtime application or pure head construction.

23. As a reviewer, I want the refactor to preserve every published status, header, canonical, indexing, and body decision, so that no SEO/GEO contract changes are hidden inside an ownership cleanup.

24. As a future architecture review, I want the fallback module to expose a narrow interface with policy details hidden, so that the same suggestion is not raised again from the same friction.

25. As a future maintainer, I want the test to use the highest existing seam, so that new adapters are not introduced merely to make the fallback easier to test.

## Implementation Decisions

- Create a dedicated **Unavailable fallback** feature for **Negotiated HTML**.

- The feature owns two public entry points: the pure unavailable **Page head** projection and the existing runtime module used to mark and downgrade requests. Fallback copy, header policy, eligibility, and request storage remain implementation details.

- `routeHead` continues to select the unavailable head from route state, while the new feature owns the head's contents.

- `serverLoader` continues to mark a request when the typed failure is a `RequiredDataError`; `apply` continues to downgrade only router-produced HTML responses.

- Preserve the `WeakSet<Request>` marking mechanism, its single-use semantics, and the requirement that marking and application receive the same `Request` object.

- Preserve all current published behavior:
  - 503 status and `Service Unavailable` status text;
  - `Cache-Control: no-store`;
  - `Retry-After: 300`;
  - `X-Robots-Tag: noindex, follow`;
  - preserved `Content-Language`, `Vary`, and `Link` headers;
  - the route's own canonical URL in the **Page head**;
  - **Unavailable fallback** title and description;
  - `robots: noindex, follow` in HTML metadata;
  - no **Structured-data graph**;
  - TanStack's rendered error body remains untouched.

- Keep the existing `isIndexableMatchChain` predicate as the single source for HTML and HTTP robots decisions.

- Move the shared identity-metadata helper into a neutral document-head domain module. Both root head construction and the unavailable **Page head** projection consume it. The unavailable-fallback domain may depend on document-head models and neutral projections; document-head must not depend on the fallback runtime module.

- Move the runtime module and its focused test out of the data feature and update every production import. Do not change the start middleware's behavior or ordering.

- Export the existing HTML response middleware by name so the integration test can invoke the real production middleware directly rather than locating it by array position.

- Do not change `TwinDocuments`, `DiscoveryDocuments`, the shared machine-document response envelope, or any Machine document fallback body.

- Do not change the **Not-found fallback** response, copy, head selection, or test behavior.

- Add no glossary term and no ADR. The design reuses the existing **Unavailable fallback**, **Negotiated HTML**, **Page head**, **Surface**, and **Machine document** terms and remains reversible.

## Testing Decisions

A good test asserts externally visible behavior through the same seam callers cross. It does not assert private storage details, call counts, internal helper composition, or framework-owned markup that the module does not control.

### Test seams

- **Failure injection seam:** the existing **Data** test adapter. Replace the Data adapter with one whose required data is unavailable, causing the real loader to raise `RequiredDataError`.

- **Behavioral seam:** one **Negotiated HTML** request through a real server-entry scope, real route loader and route heads, the real request marker, and the real start middleware. Both marking and application must receive the identical `Request` instance.

No new adapter or dependency-injection seam is introduced for the fallback itself. The **Data** adapter is an existing test seam, and the behavioral test stays at the highest production seam available.

### New integration coverage

Add one route-level test under the new feature's top-level tests. It should:

- use a real HTML route whose loader requires data;
- trigger `RequiredDataError` through the unavailable **Data** adapter;
- render the merged root and route heads from the resulting error match;
- invoke the exported real response middleware with the same request;
- assert the final 503 envelope, status text, unavailable headers, canonical URL, fallback title and description, `noindex` directives, and absence of structured data;
- assert that the supplied response body is preserved without asserting TanStack's default error markup.

Prior art is the existing route-surface head coverage and Machine document route integration tests, which call production response paths rather than reconstructing every layer manually.

### Retained focused coverage

- Keep the existing runtime fallback test, updating only its import and location.
- Keep the existing `routeHead` tests and assertions, updating imports where the moved head projection requires it.
- Do not delete focused tests in favor of the integration test. The integration test proves agreement across layers; focused tests localize failures within a layer.
- No Machine document tests should change because no Machine document behavior changes.

## Out of Scope

- Changing the **Not-found fallback** design, copy, response, or tests.
- Combining **Unavailable fallback** and **Not-found fallback** under one module.
- Changing the **Twin** or **Discovery document** lifecycle, response construction, fallback bodies, or tests.
- A shared Machine document fallback runner, document registry, or path-keyed dispatch. ADR-0005 remains unchanged.
- Replacing TanStack's default error body with a custom unavailable page.
- Replacing or redesigning the `WeakSet<Request>` propagation mechanism.
- Changing which errors qualify for the HTML 503 or which response types may be downgraded.
- Changing canonical URL behavior, localization negotiation, robots policy, response caching, or structured-data rules beyond preserving them.
- Adding localization to **Machine documents**, `hreflang`, or a second canonical URL.
- Adding deployment configuration, production changes, or new publishing features.
- Updating the glossary or recording a new ADR.

## Further Notes

- The **Twin** and **Discovery document** families already place fallback selection behind their lifecycle modules. They satisfy the ownership goal without file movement.

- A feature-sized **Negotiated HTML** owner cannot own the response body: TanStack renders it, while middleware owns status and `DocumentHead` owns the head. The interface therefore covers fallback policy, head projection, request marking, and response downgrade, not every byte of the framework response.

- The shared identity helper must move to a neutral leaf module. Leaving it in `routeHead` while the new domain imports it would create a circular dependency.

- The integration test's middleware must be reachable by a named export. Looking it up through the start instance's request middleware array would couple the test to middleware order.

- The existing request-identity constraint is load-bearing. Any cloning or re-wrapping between loader and middleware would cause marking and application to observe different keys and silently skip the downgrade.

- No glossary or ADR update is justified: the relevant domain terms already exist, and this ownership change is easy to reverse.
