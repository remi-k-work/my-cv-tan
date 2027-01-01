# ADR-0005: Machine documents keep their family services; no path registry

Status: accepted
Date: 2026-12-03
Amended: 2027-01-01

## Context

An architecture review proposed binding every machine document to one registry
keyed by path, with the read-build-respond-recover-span cycle behind it. The
premise was that a new document currently touches several places and that the
two services duplicate their lifecycle.

That premise had already weakened. Every document shares one response
constructor (`machineDocumentResponse`), required-data recovery delegates its
decision and unavailable outcome construction to `UnavailableFallback`, and
`MachineDocumentLifecycle` owns preparation, runtime and per-key caching,
required-data recovery, not-found handling, and serving for every Machine
document. The family services (`TwinDocuments` for the Twins and
`DiscoveryDocuments` for the discovery documents) supply their dataset reads,
renderers, Surface facts, and fallback and not-found bodies. What remains is
the navigation question — which service owns this document — and the
per-document service member.

The two families also differ in substance, not just naming. The experience Twin
resolves a slug from the request, can answer 404 with an optional location, and
reads a different dataset. The static Twins read one dataset each or none.
`robots.txt` reads nothing at all. Sitemap and `llms.txt` have fixed locations
and never 404. A single definition type would have to carry 404 outcomes,
dynamic slugs, dynamic locations, and heterogeneous data reads.

There are seven machine-document handlers and seven route files. TanStack
requires each route's `server` object to be spelled literally, so a helper
cannot generate the route options; the route file is the URL declaration and
the server-only boundary either way.

## Decision

Machine documents stay with the service of their domain family:

- `TwinDocuments` owns the **Twins** — home, education, contact, and the
  experience Twin.
- `DiscoveryDocuments` owns the **Discovery documents** — `robots.txt`,
  `sitemap.xml`, and `llms.txt`.

There is no registry keyed by URL path or document identity, and ADR-0003's
service enumeration includes the lifecycle service. The URL key belongs to the
route file, not the service.

The shared Machine-document lifecycle owner is `MachineDocumentLifecycle`. It
keeps the three lifecycle shapes that match the real differences between
documents — fixed prebuilt text with no required read, runtime-cached required
read, and keyed required read — instead of taking a uniform document-definition
interface. It composes the pure response-envelope module, which owns outcome
vocabulary, identity types, response preparation, and headers, statuses,
conditional, and `HEAD` semantics, and it serves each request a fresh
`Response`. `UnavailableFallback` keeps owning unavailable outcome
construction and the required-data recovery decision, while the lifecycle
service keeps the prepared recovery responder cache. Only the lifecycle module
— the service and its exported twin not-found responder — selects outcomes and
calls the response builder for serving; the Twin and Discovery families no
longer construct outcome records or not-found response envelopes. Callers pass
outcome-free Surface facts, the lifecycle module derives Twin and Discovery
document identities without a runtime service, and it provides the twin
not-found responder for direct 404s. Families keep owning Page address and link
conventions, dataset reads, renderers, identities' Surface facts, and fallback
and not-found bodies.

## Considered Options

- **One `Documents` service keyed by URL path**: rejected. The experience Twin
  has no fixed path, so the key duplicates the router's own work and forces
  every route file to carry a second path literal. A path is a route, not a
  document identity.
- **One `Documents` service keyed by document identity** (`home`, `education`,
  `contact`, `experience`, `llms`, `sitemap`, `robots`) with the family as a
  property: rejected. It buys a one-table view at the cost of the glossary's
  own two families. Call sites already name the document — `twins.home`,
  `documents.aiIndex` — so the registry adds a lookup without removing a decision.
- **Give every Machine document one uniform definition interface behind a
  shared owner**: rejected. The documents differ in their success shape (a
  rendered Twin versus a dataset-built body) and in where their content location
  comes from (the request versus a constant). A single definition interface
  would take the union of those configs: a wider interface, not a deeper one.
- **Keep both family services with a shared `MachineDocumentLifecycle` owner**:
  accepted. The lifecycle service has three explicit shapes — fixed,
  runtime-cached, and keyed — so each document's real lifecycle differences stay
  in its type while preparation, caching, recovery, not-found handling, and
  serving have one owner.

## Consequences

- Adding a document means one family service member, one lifecycle shape, and
  one route file. It does not mean a registry entry plus a route file.
- The navigation question remains: a developer must know whether a document is
  a **Twin** or a **Discovery document**. The glossary defines both terms and
  the service names match them, so the answer follows from what the document
  is, not from a table to consult.
- The report's "eight handlers" count was already stale when written; there are
  seven today. Counts in future reviews should be read from the route files.
- `MachineDocumentLifecycle` is the single owner of Machine-document
  preparation, caching, required-data recovery, not-found handling, and serving,
  and the only serving seam callers use. Outcome selection and outcome
  vocabulary therefore stay with the lifecycle owner, while family callers pass
  outcome-free facts.
- The pure response-envelope module stays pure and separate: it owns outcome
  vocabulary, identity types, response preparation, and headers, statuses,
  conditional, and `HEAD` semantics, and the lifecycle service composes it.
- `UnavailableFallback` keeps owning unavailable outcome construction and the
  required-data recovery decision; the prepared recovery responder cache stays
  with the lifecycle service, bounded and distinct per kind, outcome, and
  location.
- The family services remain responsible for their content: dataset reads,
  renderers, identities' Surface facts, and fallback and not-found bodies.

## Revisit trigger

Revisit if a third machine-surface family appears, or if the two services grow
a shared member shape that the response envelope and the lifecycle helpers do
not already absorb. A registry that only dispatches to the same handlers is a
middle man, not a deeper module.
