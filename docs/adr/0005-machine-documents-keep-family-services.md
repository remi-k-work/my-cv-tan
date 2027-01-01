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
constructor (`machineDocumentResponse`), every failing pipeline shares one recovery
helper (`recoverUnavailableDocument`), and each family already has one lifecycle
composition: `serveTwin` for the Twins and the `DOCUMENTS` record for the
discovery documents. What remains is the navigation question — which service
owns this document — and the per-document service member.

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

The Unavailable fallback owner now constructs the unavailable Machine document
outcome and responder from each Surface's fallback body and existing document
identity, and owns the required-data recovery decision. The Machine-document
cache still owns the prepared recovery responder cache. Family document
lifecycles and fallback body content remain with their family services.

## Decision

Machine documents stay with the service of their domain family:

- `TwinDocuments` owns the **Twins** — home, education, contact, and the
  experience Twin.
- `DiscoveryDocuments` owns the **Discovery documents** — `robots.txt`,
  `sitemap.xml`, and `llms.txt`.

There is no registry keyed by URL path or document identity, and ADR-0003's
service enumeration is unchanged. The URL key belongs to the route file, not
the service.

Machine-document unavailable recovery delegates to `UnavailableFallback`: Twin
and Discovery families supply only their fallback body and existing document
identity, the fallback owner constructs the unavailable outcome and responder
(delegating the response envelope to `machineDocumentResponse`), and
`MachineDocumentCache` keeps the prepared recovery responder cache. Family
document lifecycles and fallback body ownership stay unchanged; reconciling
Machine-document lifecycle ownership remains out of scope.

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
- **Keep both services and extract a shared lifecycle runner**: rejected. The
  family lifecycles already live in `serveTwin` and the `DOCUMENTS` record, and
  they differ in their success shape (a rendered Twin versus a dataset-built
  body) and in where their content location comes from (the request versus a
  constant). A shared runner would take the union of those configs: a wider
  interface, not a deeper one.
- **Keep the family split**: accepted.

## Consequences

- Adding a document means one service member and one route file. It does not
  mean a registry entry plus a route file.
- The navigation question remains: a developer must know whether a document is
  a **Twin** or a **Discovery document**. The glossary defines both terms and
  the service names match them, so the answer follows from what the document
  is, not from a table to consult.
- The report's "eight handlers" count was already stale when written; there are
  seven today. Counts in future reviews should be read from the route files.
- Unavailable Machine-document outcome construction and the recovery decision
  have one owner across Surfaces; the response envelope stays with the shared
  response builder and the prepared recovery responder cache stays with the
  Machine-document cache.

## Revisit trigger

Revisit if a third machine-surface family appears, or if the two services grow
a shared member shape that the response envelope and the lifecycle helpers do
not already absorb. A registry that only dispatches to the same handlers is a
middle man, not a deeper module.
