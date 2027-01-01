# Reconcile Machine-document lifecycle ownership

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

The **Machine document** **Surfaces** — the **Twins** and the **Discovery documents** — have a lifecycle that spans response preparation, successful-body caching, required-data recovery, not-found handling, and request serving. One shared Effect service already does that work for every document, but it is named and documented as a response cache. ADR-0005 still rejects a shared lifecycle runner and records that **Twin** and **Discovery document** services own the document lifecycles, then adds an amendment saying lifecycle reconciliation remains out of scope. The decision record and the live owner therefore disagree about who owns the lifecycle.

From the site owner's perspective, every Machine document response is correct today. The cost is architectural clarity and confidence: a reader following ADR-0005 looks for lifecycle code in the family services and finds only configuration, while the actual owner is misnamed a cache; callers still supply outcome-shaped records or build a not-found response directly for malformed **Experience** Twin addresses; and the ownership contradiction has been carried as an explicit debt note. Future machine-surface changes must guess where lifecycle behavior belongs.

## Solution

Make the shared Machine-document lifecycle the single, plainly named owner, and amend ADR-0005 in place to record it.

The existing shared Effect service becomes `MachineDocumentLifecycle`. It keeps the three lifecycle shapes that match the real differences between documents — fixed, runtime-cached, and keyed — and composes the pure response-envelope module and the **Unavailable fallback** service. `UnavailableFallback` keeps owning unavailable outcome construction and the required-data recovery decision; the pure envelope module stays pure and owns the response envelope. Only the lifecycle service selects outcomes and serves requests, so the **Twin** and **Discovery document** families no longer import the response builder or construct Machine-document outcome records.

The lifecycle module also exposes pure identity constructors and a twin not-found responder. **Twin** identity derives from a **Page address**; **Discovery document** identity derives from kind and location; families keep owning **Page address** and link conventions per ADR-0007. The **Experience** Twin's malformed or unsupported-address 404 moves behind the twin not-found responder, taking the Twins-owned not-found body and an optional `Content-Location`. Caller inputs become outcome-free: the keyed not-found hook supplies only a body and optional location, and the lifecycle owner adds outcome vocabulary.

All visible behavior stays identical: successful documents are prepared once and served repeatedly with independent responses, successful reads are cached for the runtime or per key, failed reads stay retryable and recover through the shared Unavailable fallback, recovery envelopes are reused and bounded with the same eviction, ETags, conditional and `HEAD` responses, headers, statuses, bodies, and language rules are unchanged. ADR-0003's service enumeration names the lifecycle service, and `GLOSSARY.md` stays unchanged.

## User Stories

1. As a future maintainer, I want one named Machine-document lifecycle owner, so that understanding how a Machine document is read, built, cached, recovered, and served does not require reconstructing it from a cache and two family services.
2. As a future maintainer, I want the owner named `MachineDocumentLifecycle`, so that its name states its responsibility instead of describing only its caching role.
3. As a future maintainer, I want the lifecycle service to keep the three lifecycle shapes — fixed, runtime-cached, and keyed — so that each document's real lifecycle differences stay explicit in its type.
4. As a future maintainer, I want no single uniform document-definition interface with optional parts, so that the lifecycle does not take the union of every document's configuration.
5. As a future maintainer, I want the pure response-envelope module to stay pure and separate, so that ADR-0003's service/projection split remains intact.
6. As a future maintainer, I want the lifecycle owner to compose the pure envelope module, so that only the lifecycle service calls the response builder for serving decisions.
7. As a future maintainer, I want `UnavailableFallback` to keep owning unavailable outcome construction and the required-data recovery decision, so that the previous Unavailable fallback ownership decision is not reopened.
8. As a future maintainer, I want the lifecycle service to own outcome selection and serving, so that outcome vocabulary has one serving owner.
9. As a future maintainer, I want the lifecycle module to export pure identity constructors for **Twin** and **Discovery document** identities, so that callers do not restate identity records or outcome vocabulary.
10. As a future maintainer, I want **Twin** identity to derive from a **Page address**, so that canonical and Twin location facts stay owned by the page address.
11. As a future maintainer, I want **Discovery document** identity to derive from kind and location, so that each protocol document keeps its constant location without a shared path table.
12. As a future maintainer, I want identity constructors usable without a runtime service, so that pure construction needs no Effect runtime.
13. As a future maintainer, I want the **Twin** and **Discovery document** services to keep owning data reads, renderers, identities' Surface facts, fallback bodies, and not-found bodies, so that each family remains responsible for its content.
14. As a future maintainer, I want caller lifecycle inputs to be outcome-free, so that families pass facts and the lifecycle owner decides the outcome.
15. As a future maintainer, I want the keyed not-found hook to supply only a body and optional `Content-Location`, so that callers never construct a not-found outcome record.
16. As a future maintainer, I want the lifecycle module to provide a twin not-found responder that takes a body and optional `Content-Location`, so that direct not-found responses have one owner.
17. As a future maintainer, I want the **Experience** Twin's malformed or unsupported-address 404 to use that responder, so that no family builds a not-found response envelope directly.
18. As a future maintainer, I want the Twins-owned not-found body to stay in the Twins domain, so that fallback and error body ownership stays with each Surface as settled.
19. As a future maintainer, I want a malformed or unsupported **Experience** Twin address to publish no `Content-Location`, while an unknown slug still names the queried Twin, so that the existing 404 location behavior is preserved.
20. As a future maintainer, I want successful body preparation to stay once per document or key for the runtime lifetime, so that repeated requests never re-read or re-encode content.
21. As a future maintainer, I want each request to receive an independent `Response`, so that reused prepared envelopes cannot leak mutable response state between requests.
22. As a future maintainer, I want failed builds to remain retryable and never cached, so that a transient required-data failure can recover on a later request.
23. As a future maintainer, I want required-data failures to keep delegating through `UnavailableFallback`, so that only required-data errors become unavailable outcomes.
24. As a future maintainer, I want unavailable and not-found responses to keep reusing prepared recovery envelopes, so that repeated recovery does not re-read or re-encode fallback bodies.
25. As a future maintainer, I want recovery envelopes to keep their bounded capacity, least-recently-used eviction, and per-kind distinction at one location, so that memory stays bounded and document types cannot collide.
26. As a future maintainer, I want keyed documents to keep caching successful keys for the runtime lifetime and returning not-found for missing keys, so that catalog lookups and repeated misses behave as before.
27. As a future maintainer, I want fixed documents to keep needing no required read and no recovery path, so that `robots.txt` and the contact Twin stay always available without fabricated fallback behavior.
28. As a future maintainer, I want ETag encoding, conditional requests, `HEAD`, and `304` behavior to stay in the pure envelope module and lifecycle preparation, so that response semantics are unchanged.
29. As a future maintainer, I want all Machine-document headers, statuses, content types, language rules, links, and bodies to stay unchanged, so that every **Surface** behaves identically.
30. As a future maintainer, I want all seven Machine documents to keep their existing route entry points and server handlers, so that route files and addresses need no change.
31. As a future maintainer, I want the composition layer and test wiring helper to keep their names and shape, so that production and test runtime composition changes only the service it provides.
32. As a future maintainer, I want the pure envelope module to keep its name and seam, so that existing response tests remain valid where they are.
33. As a future maintainer, I want ADR-0005 amended in place, keeping its title and its family-services/no-path-registry decision while replacing the rejected shared-runner text with the shared lifecycle owner and removing the out-of-scope note, so that the decision record matches the implementation.
34. As a future maintainer, I want no new path or document registry, so that ADR-0005's rejected options remain rejected.
35. As a future maintainer, I want ADR-0003's service enumeration updated with the lifecycle service, so that the service list matches the code.
36. As a future maintainer, I want `GLOSSARY.md` unchanged with no new lifecycle term, so that **Machine document**, **Twin**, and **Discovery document** remain the vocabulary and an internal module name does not become a domain term.
37. As a reviewer, I want the existing cache tests moved and renamed to the lifecycle service seam with their behavior assertions intact, so that caching, retry, recovery reuse/eviction, and kind distinction stay protected.
38. As a reviewer, I want lifecycle seam tests for identity constructors, the twin not-found responder, and outcome-free caller inputs, so that the new interface is exercised directly.
39. As a reviewer, I want pure envelope tests to stay at the envelope seam unchanged, so that response-envelope behavior remains independently pinned.
40. As a reviewer, I want family service tests to keep their behavior assertions with updated wiring only, so that required-data recovery, projection counts, ETag reuse, and English-only output stay protected.
41. As a reviewer, I want route-surface tests to keep their assertions unchanged, so that the end-to-end document routes, revalidation, not-found locations, English-only output, and middleware cookie stripping stay protected without a new harness.
42. As a site owner, I want no new dependency, translated string, data read, route, runtime layer, configuration, cache capacity, or **Surface** output change, so that this reconciliation has no product-side cost.
43. As a future maintainer, I want edited and new code to follow ADR-0008 Effect module conventions and ADR-0009 placement, so that the project's coding standards stay respected.
44. As a developer, I want typecheck, lint, and the full test suite green after each slice, so that the reconciliation is verified incrementally before commit.

## Implementation Decisions

### Ownership and module boundary

- The shared Effect service is renamed to `MachineDocumentLifecycle`; its module, service tag, and tests follow the name. It replaces the current cache service.
- The lifecycle service remains in the shared HTTP library layer; no feature folder, new service, dependency, or runtime layer is introduced.
- The pure response-envelope module stays separate and keeps its name, owning outcome vocabulary, identity types, response preparation, headers/statuses, conditional and `HEAD` semantics. The lifecycle service composes it and becomes the only serving seam that callers use.
- The composition layer and test wiring helper that merge the two family services, the catalog, and the lifecycle keep their names; only the service they provide/lookup changes.
- `UnavailableFallback` keeps owning unavailable outcome construction and the required-data recovery decision. The lifecycle service composes that service and keeps the prepared recovery responder cache.

### Lifecycle interface and caller facts

- The lifecycle service keeps three lifecycle shapes as its interface:
  - fixed prebuilt text with a document identity and no required read or recovery;
  - runtime-cached required read that renders document text and identity, with an unavailable body;
  - keyed required read that returns an optional document value, a renderer returning text and identity, an unavailable fallback, and a not-found hook.
- Callers supply Surface facts, not outcome vocabulary:
  - the keyed not-found hook supplies only a body and optional `Content-Location`;
  - the unavailable hook continues to supply fallback body and data-backed identity;
  - the lifecycle owner adds outcome selection and constructs Machine-document outcomes and recovery responders.
- No generic document-definition record with optional parts is introduced; the three lifecycle shapes remain distinct to avoid taking the union of every document's configuration.
- Behavior of caching, retry, recovery reuse/eviction, and serving stays unchanged: successful reads are cached for the runtime lifetime or per key, failures are not cached, recovery envelopes are prepared once per kind/outcome/location key within bounded capacity with least-recently-used eviction, and each request gets a fresh `Response`.

### Identity, outcomes, and not-found ownership

- The lifecycle module exports pure identity constructors:
  - Twin identity from a **Page address** (canonical and Twin location);
  - Discovery document identity from its kind and location.
- Identity construction needs no runtime service. Families continue to own **Page address** and link constants per ADR-0007; the lifecycle module only derives identity records from those facts.
- The lifecycle module exports a twin not-found responder taking the Twins-owned not-found body and an optional `Content-Location`.
- The **Experience** Twin's malformed or unsupported-address 404 uses that responder with no location; the unknown-slug case keeps its queried Twin location through the keyed not-found hook.
- The not-found Twin body stays in the Twins domain and is passed into the lifecycle interface; no fallback or not-found body moves into the lifecycle module.

### Records and conventions

- ADR-0005 is amended in place: it keeps its title and its family-services/no-path-registry decision, replaces the rejected shared-lifecycle-runner option with the shared lifecycle owner it now records, updates consequences, and removes the “reconciliation remains out of scope” note.
- ADR-0003's service enumeration is updated to include the lifecycle service.
- `GLOSSARY.md` is unchanged; no “lifecycle” glossary term is added, and no new ADR is created.
- No new dependency, translated string, data read, route, runtime configuration, cache capacity, or **Surface** output is introduced. Edited and new code follows ADR-0008 and ADR-0009.

## Testing Decisions

- **What makes a good test:** assert observable behavior at the module interface — document responses, caching/recovery reuse, retry, identity and outcome construction, not-found locations, and end-to-end route output — without pinning internal cache structures or middleware mechanics.
- **Primary seam — Machine-document lifecycle service:** move and rename the existing cache tests here and keep their behavior assertions: prepared once, independent responses per request, runtime and per-key caching, retry of failed builds, recovery envelope reuse and eviction, kind distinction at one location, and no `304` on fallbacks. Extend them for pure identity constructors, the twin not-found responder with and without `Content-Location`, outcome-free caller inputs, and outcome selection staying inside the lifecycle. Prior art: the current Machine-document cache tests.
- **Pure envelope seam:** keep the existing response-builder tests and type tests unchanged at the pure envelope module seam — status, headers, content types, links, language, conditional requests, and `HEAD`.
- **Family service seams:** keep existing Twin and Discovery service behavior tests with updated wiring and imports only; they prove required-data recovery, fixed contact and `robots.txt` behavior, experience catalog/projection counts, ETag reuse, and English-only output.
- **Route-surface seam:** keep existing Twin, Discovery, and Machine-document route tests with assertions unchanged — served documents, ETag/`304`, not-found `404` locations, English-only output, and middleware cookie stripping.
- **No new harness:** no component, browser, middleware, runtime, or cache-internals test harness is introduced.
- **Verification:** typecheck, lint, and the full test suite must be green after every slice.

## Out of Scope

- Reopening the **Unavailable fallback** ownership of unavailable outcome construction and the required-data recovery decision, or moving fallback/not-found bodies into the lifecycle module.
- Merging the pure response-envelope module into the Effect service, or changing response-envelope behavior.
- Introducing a uniform document-definition interface with optional parts, a document registry keyed by path or identity, or a new service/layer/feature folder.
- Changing Machine-document output: statuses, headers, ETags, conditional/`HEAD`/`304` behavior, bodies, language rules, caching capacity, eviction, retry, or recovery reuse.
- Changing route files, handlers, loaders, **Page read** data, translations, dependencies, runtime configuration, or response behavior.
- Amending ADRs other than ADR-0003 and ADR-0005, adding a glossary term, or revisiting the modals or view-transition candidates.

## Further Notes

- This spec comes from the architecture review candidate “Reconcile Machine-document lifecycle ownership”, refined through grilling rounds that settled the shared owner direction, the pure-envelope boundary, the three lifecycle shapes, identity ownership, the twin not-found responder, naming, outcome-free inputs, body ownership, records, and test seams.
- The review report predates the Unavailable fallback work: ADR-0005 was already amended to record shared recovery ownership and to defer lifecycle reconciliation, and family callers already stopped constructing unavailable outcome literals. The remaining contradiction is that the shared cache owns the lifecycle while the ADR still rejects a shared lifecycle runner and the service name hides its role.
- The accepted trade-off is keeping three lifecycle shapes instead of one generic definition interface: each shape maps to a genuinely different read/caching/recovery cycle, and a single optional-heavy interface would be wider rather than deeper.
