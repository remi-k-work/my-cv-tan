# Page reads: one declaration driving data, RPC, and loaders

Status: ready-for-agent
Date: 2026-12-31

## Problem Statement

The portfolio's localized data is exposed to pages as three **Page reads** — **Page highlights**, the **Experience** list, and the education list. The read names and value types are stated once as a contract type, but the live read path restates the same three reads in the server data adapter, the data RPC member list, the RPC handler layer, the server page-loader source builder, and the client page-loader source builder. Adding, renaming, or removing a **Page read** therefore means editing six lists that can drift; the type system catches drift only where a missing member happens to be referenced, and the handler layer and loader source builders are hand-written pass-throughs that add no behavior.

From the site owner's perspective, page content already works and visitors see nothing wrong. The cost is maintenance: one concept is spread across several shallow modules, server and client read inventories can fall out of step, and the wiring from a declared **Page read** through the RPC adapter to a page loader has no single owner.

## Solution

Make one shared **Page read** declaration the single owner of the read keys and their value schemas. The server `Data` adapter remains the sole owner of assets, decoding and validation, and the random **Page highlights** selection, keyed by every declared **Page read** with compile-time completeness. The data RPC members remain an explicit, exhaustively-keyed record that references the declaration's schemas; the RPC handler layer derives from the declaration by mapping every declared key to the server `Data` reader at the negotiated language. Both page-loader source builders derive their read records from the declaration by mapping every declared key to the server or client adapter.

The server `Data` service and the client data RPC client remain the two adapters at the seam; no new shared service tag is introduced. The lazy per-read RPC contract, the three-effect `PageData` shape, loader signatures, the negotiated language resolved at each data entry per ADR-0006, and every visitor-visible behavior stay unchanged. Compile-time mapped records make missing or extra entries impossible, and a declaration-driven RPC adapter test exercises every declared **Page read** through the real HTTP handler.

## User Stories

1. As a future maintainer, I want one shared **Page read** declaration to own the read keys and value schemas, so that the set of readable datasets has a single owner.
2. As a future maintainer, I want the `PageReads` contract type derived from that declaration, so that a parallel hand-maintained type record cannot fall out of sync.
3. As a future maintainer, I want the previous standalone contract module removed, so that readers find the declaration where the **Page read** concept lives.
4. As a future maintainer, I want the shared declaration to contain only keys and value schemas, so that it does not become a kitchen sink of assets, labels, or behavior hooks.
5. As a future maintainer, I want asset imports kept out of the shared declaration, so that server-only data is not pulled into the client bundle and Vite's static import analysis is not bypassed.
6. As a future maintainer, I want the server `Data` adapter to own the asset pairs, decoding and validation, **Experience** slug-parity checks, and random **Page highlights** selection, so that dataset-specific behavior stays behind the server adapter.
7. As a future maintainer, I want the server `Data` reader record keyed by every declared **Page read** with compile-time completeness, so that a missing or extra server reader is a type error instead of a runtime surprise.
8. As a future maintainer, I want the existing `Data` service interface shape and language-capture semantics preserved, so that existing data tests and callers keep working unchanged.
9. As a future maintainer, I want the data RPC members kept as an explicit, exhaustively-keyed record referencing the declaration's schemas, so that wire tags and Effect RPC types stay readable and verifiable.
10. As a future maintainer, I want a missing, extra, or renamed RPC member to fail type checking against the declaration, so that the RPC surface cannot silently lag the **Page read** inventory.
11. As a future maintainer, I want the RPC handler layer derived from the declared keys, so that hand-written per-read pass-through bodies are deleted.
12. As a future maintainer, I want the RPC handler to resolve the negotiated language per data entry and forward to the matching server `Data` reader, so that ADR-0006's explicit-language decision remains intact.
13. As a future maintainer, I want the data RPC endpoint path, protocol, member names, and client interface unchanged, so that no client or route needs to change.
14. As a future maintainer, I want the client **Page read** RPC members to stay lazy, so that a page still fetches only the reads it actually requests.
15. As a visitor on the contact page, I want page loading to request only **Page highlights**, so that the page does not fetch unused datasets.
16. As a visitor on the overview and education pages, I want each page to request only its required pair of **Page reads**, so that load behavior and performance stay unchanged.
17. As a visitor, I want all page content and page-loading behavior to remain identical, so that the refactor is invisible to me.
18. As a future maintainer, I want `PageData` to keep its three-effect shape, so that loader and route contracts do not change.
19. As a future maintainer, I want the server and client page-loader source builders derived by mapping every declared **Page read** to its adapter, so that no hand-listed three-key read object remains.
20. As a future maintainer, I want missing or extra entries in either loader source builder to be compile errors, so that server and client inventories stay aligned with the declaration.
21. As a future maintainer, I want the server `Data` service and the client data RPC client to remain the two adapters at the seam, so that no new shared context tag or layer swap is introduced.
22. As a future maintainer, I want declaration-driven glue to live with the data feature, so that the page loaders remain thin composition roots.
23. As a reviewer, I want one declaration-driven RPC adapter test to walk every declared **Page read** through the real HTTP handler using an in-process RPC client and a stub `Data` layer, so that the declaration-to-wire-to-client path is covered end to end.
24. As a reviewer, I want that test to assert negotiated-language forwarding, optional availability results, and successful round-trip values for every declared **Page read**, so that both the available and unavailable paths are exercised.
25. As a future maintainer, I want the existing `Data` value tests to remain unchanged, so that asset decoding, slug parity, random **Page highlights** selection, and language capture remain pinned.
26. As a future maintainer, I want the existing loader tests, route-surface tests, and cross-surface tests to remain green, so that the refactor proves behavior preservation through the highest existing seams.
27. As a future maintainer, I want compile-time completeness checks rather than runtime reflection for adapters, RPC members, and loader builders, so that missing wiring fails at typecheck time.
28. As a future maintainer, I want no new test framework or test helper introduced for this work, so that tests build on existing in-process RPC and loader prior art.
29. As a future maintainer, I want **Page read** defined in the project glossary, so that the concept is named consistently in code, specs, and reviews.
30. As a reviewer, I want no new ADR for this change, because the work is reversible and stays consistent with ADR-0006 and ADR-0009.
31. As a future maintainer, I want a new **Page read** to require one shared declaration entry plus one server asset-adapter entry, so that adding a dataset is a small, compiler-checked change.
32. As a future maintainer, I want the existing three **Page read** names to stay identical across declaration, server adapter, RPC member list, client methods, and loaders, so that nothing on the wire or in route data is renamed.
33. As a future maintainer, I want the work split into independently green tickets, so that the declaration and server adapter can land before the RPC and loader derivations proceed in parallel.
34. As a site owner, I want no changes to **Twin**s, **Discovery document**s, **Page head**s, the **Structured-data graph**, or any **Surface**, so that publishing and SEO/GEO behavior are untouched.
35. As a future maintainer, I want the `Page read` declaration to be the place a future dataset is added, so that the parallel-record smell cannot return through a new hand-listed read path.

## Implementation Decisions

### Vocabulary

- **Page read** is the canonical term, added to `GLOSSARY.md` under Domain Content & Projections: one localized dataset a page loader can request — **Page highlights**, the **Experience** list, or the education list — which may be unavailable.
- The deepened module is named **Page reads**; avoid "Data read", "page dataset", and "loader query".

### Declaration

- A new shared **Page read** declaration lives in the data feature's domain layer and owns only a key-to-value-schema record for the existing three reads.
- `PageReads` is derived from that declaration; the previous standalone contract module that only held `PageReads` is deleted and all imports move to the declaration.
- The declaration carries no asset imports, labels, asset hints, or behavior hooks. Asset pairs, schema decoding/validation, **Experience** slug-parity checks, and random **Page highlights** selection stay in the server `Data` adapter.

### Server adapter

- `Data` remains an Effect service and the server adapter behind the seam.
- Its reader record is keyed by every declared **Page read** with compile-time completeness so a missing or extra reader is a type error.
- Existing reader behavior and language-capture semantics are unchanged: **Page highlights** chooses randomly from the localized list, the **Experience** list validates matching unique slugs across languages, and the education list decodes directly.

### RPC adapter

- The data RPC member list stays explicit and exhaustively keyed by the declared **Page read** keys, referencing the declaration's value schemas wrapped for optional availability; missing, extra, or renamed members are compile errors.
- The RPC handler layer derives from the declared keys: each key maps to the matching server `Data` reader with the negotiated language resolved when the handler executes, preserving ADR-0006's per-data-entry language resolution.
- The endpoint path, protocol, member names, lazy per-read behavior, and client methods are unchanged; there is no single snapshot RPC returning all reads.
- The client data RPC client remains the client adapter; no new common context tag or layer swap is introduced.

### Loaders

- `PageData` keeps its mapped three-effect shape over `PageReads`.
- Server and client page-loader source builders derive by mapping every declared **Page read** key to the corresponding adapter read (server `Data` with the resolved language, or the client data RPC client member); no hand-built read objects remain.
- Loader signatures and route behavior are unchanged: contact requests only **Page highlights**, overview and education request two reads, and experience details request the **Experience** list.
- Declaration-driven glue lives with the data feature; page loaders stay thin composition roots.

### Testing and completeness

- Compile-time mapped records enforce completeness for the server adapter, RPC member record, and both loader source builders.
- One declaration-driven RPC adapter test walks every declared **Page read** through the real HTTP handler with an in-process RPC client and a stub `Data` layer, asserting language forwarding, `Option` results for available and unavailable data, and success shape.
- Existing `Data` value tests and loader/route-surface/cross-surface tests stay unchanged and serve as the regression seams.
- No private helper is exported for testing and no new test infrastructure is added.

### Documentation and sequencing

- `GLOSSARY.md` is updated with the **Page read** entry.
- No new ADR is created and ADR-0006 and ADR-0009 are not amended; the explicit-language decision, unchanged `PageData` contract, and feature-folder layout are respected.
- Work is published as three tickets in dependency order: (01) declaration and server `Data` adapter, (02) data RPC surface, (03) loader `PageData` builders; tickets 02 and 03 are each blocked only by 01 and may proceed in parallel.

## Testing Decisions

- **Good test:** assert external behavior through existing module seams, not implementation details; prefer the highest existing seam and add no new test infrastructure.
- **Primary new seam — declaration-driven RPC adapter:** the existing data RPC HTTP handler surface, driven by an in-process RPC client and a stub `Data` layer. The test iterates every declared **Page read** and asserts negotiated-language forwarding, optional availability results, and success shape. Prior art: the in-process RPC client test helper and the contact-me RPC handler test.
- **Existing `Data` seam:** unchanged tests cover localized values, **Experience** slug parity, random **Page highlights** selection, and language capture.
- **Existing loader seams:** unchanged tests cover the overview, education, contact, and experience loaders, the server page loader composition, and client-loader interruption; route-surface and cross-surface tests remain green.
- **Compile-time completeness:** mapped record checks for the server adapter, RPC members, and both loader sources are verified by typecheck; they are not a runtime test seam.
- **No new runtime seams:** the declaration itself needs no separate unit test; its behavior is exercised through the adapters and the RPC handler test.

## Out of Scope

- Collapsing the data RPC into a single snapshot call that returns all **Page reads** at once.
- Changing which reads a page requests, background prefetching, or caching behavior.
- Adding a new shared context tag, layer swap, or common service interface for data reads.
- Changing ADR-0006 or ADR-0009, or creating a new ADR.
- Touching **Twin**s, **Discovery document**s, **Page head**s, the **Structured-data graph**, the **AI index**, the sitemap, or any other **Surface**.
- Revisiting unrelated architecture candidates such as the Typewriter, Embla rail hooks, page-head caching, or publication memoization.
- Adding, renaming, or removing an actual **Page read** dataset; this work only establishes the mechanism.
- Generic factory generation of RPC members from the declaration; the member list stays explicit and compile-time checked.
- Any visitor-visible change, URL change, schema/data change, new dependency, or new test framework.

## Further Notes

- This spec came from the architecture review's Strong candidate, "Declare the localized page reads once", and the subsequent grilling rounds that settled declaration scope, the lazy per-read contract, the existing two-adapter seam, naming/glossary, explicit RPC members, derived handler/loader builders, declaration contents/placement, and test strategy.
- The glossary entry for **Page read** has already been added to `GLOSSARY.md`.
- The three datasets currently behave differently behind the declaration, which is why assets and dataset-specific behavior stay in the server adapter rather than moving into the shared declaration.
- ADR-0006's revisit trigger (a third data entry or a shared request context) remains unchanged; this work adds no new data entry and preserves per-data-entry language resolution.
- Implementation tickets live under `.scratch/page-reads/issues/`.
