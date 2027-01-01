# 01: Give Machine documents one lifecycle owner

Part of the [machine-document-lifecycle spec](../spec.md).

**What to build:** Replace the shared Machine-document cache service with `MachineDocumentLifecycle` as the single Machine-document lifecycle owner. The service keeps its three lifecycle shapes — fixed prebuilt text with no required read, runtime-cached required read, and keyed required read — and composes the pure response-envelope module and `UnavailableFallback`; the pure envelope module stays pure and separate, `UnavailableFallback` keeps owning unavailable outcome construction and the required-data recovery decision, and only the lifecycle service calls the response builder for serving. Export pure identity constructors from the lifecycle module — **Twin** identity from a **Page address**, **Discovery document** identity from kind and location — and a twin not-found responder taking the Twins-owned not-found body and optional `Content-Location`; no path or document registry is introduced. Make caller inputs outcome-free: the keyed not-found hook supplies only a body and optional `Content-Location`, and the lifecycle owner selects and constructs outcomes and recovery responders. Migrate `TwinDocuments` and `DiscoveryDocuments` onto the lifecycle service, use the lifecycle identity constructors, and route the **Experience** Twin's malformed or unsupported-address 404 through the twin not-found responder with no location, while the unknown-slug case keeps its queried Twin location through the keyed not-found hook and the not-found body stays in the Twins domain. Update composition and test wiring, move and rename the existing cache tests to the lifecycle service seam with their behavior assertions intact, and extend them for the identity constructors, the twin not-found responder, and outcome-free caller inputs. Keep pure envelope tests unchanged at their seam, keep family service tests with behavior assertions and updated wiring only, and keep route-surface tests unchanged. All Machine-document responses, headers, statuses, bodies, caching, retry, recovery reuse/eviction, ETag/conditional/`HEAD` behavior, and route entry points stay behaviorally identical.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] The shared service is renamed to `MachineDocumentLifecycle`; its module, service tag, and tests follow the name, while the composition layer and test wiring helper keep their names.
- [x] The lifecycle service keeps the fixed, runtime-cached, and keyed lifecycle shapes and introduces no generic document-definition record or document registry.
- [x] The pure response-envelope module stays pure and separate; the lifecycle service composes it and is the only serving seam callers use.
- [x] `UnavailableFallback` keeps owning unavailable outcome construction and the required-data recovery decision.
- [x] The lifecycle module exports pure identity constructors for **Twin** identity from a **Page address** and **Discovery document** identity from kind and location, usable without a runtime service.
- [x] The lifecycle module exports a twin not-found responder taking the Twins-owned not-found body and optional `Content-Location`.
- [x] Caller inputs are outcome-free: keyed not-found supplies only a body and optional `Content-Location`, and the lifecycle owner adds outcome vocabulary.
- [x] `TwinDocuments` and `DiscoveryDocuments` use the lifecycle service and identity constructors, and the **Experience** Twin malformed or unsupported-address 404 uses the twin not-found responder with no `Content-Location`.
- [x] The not-found Twin body stays in the Twins domain, and an unknown slug still publishes the queried Twin location.
- [x] Successful reads remain cached for the runtime lifetime or per key, failed builds remain retryable, recovery envelopes keep bounded per-kind reuse/eviction, and each request receives an independent `Response`.
- [x] All Machine-document responses, headers, statuses, bodies, language rules, ETags, conditional/`HEAD` behavior, and route entry points are behaviorally unchanged.
- [x] Existing cache tests move to the lifecycle service seam with behavior assertions intact and cover identity constructors, the twin not-found responder, and outcome-free inputs.
- [x] Pure envelope tests stay unchanged at their seam; family service tests keep behavior assertions with updated wiring; route-surface tests stay unchanged with no new harness.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implemented on 2027-01-01: replaced `MachineDocumentCache` with `MachineDocumentLifecycle`; added pure `twinIdentity`, `discoveryDocumentIdentity`, and `twinNotFoundResponder`; made keyed not-found facts outcome-free; migrated Twins and Discovery services; removed the unavailable-fallback responder helper so the lifecycle owns response-builder calls. Verified typecheck, lint, and the full test suite (62 files, 302 tests). Commits `790a215e` and `a0c34779`.
