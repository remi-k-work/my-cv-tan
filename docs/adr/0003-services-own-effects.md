# ADR-0003: Services own effects, projections stay pure

Status: accepted
Date: 2026-11-30

## Context

The SEO/GEO surfaces are built by a mix of pure projections and runtime work. A
projection turns authored data into a head, a JSON-LD graph, a Markdown document
or a sitemap entry. Runtime work reads datasets, recovers failures, resolves a
language and writes an HTTP response.

Three styles had accumulated in one head: a service that wrapped a constant
response, per-document services that repeated the same `Datasets` +
`recoverDataFailure` pipeline, and pure builders that reached for the
process-wide translator cache (`translateFor`) instead of receiving the
translator their caller had already resolved. Handler modules re-exported
one-line selections over the services.

## Decision

Effect services own dependencies, failure recovery and I/O:

- `DiscoveryDocuments` owns `robots.txt`, `sitemap.xml` and `llms.txt` and
  exposes each as a re-runnable `Effect<Response>`.
- `Markdown` owns `Datasets` and exposes the page-twin catalogue and the
  experience twin as served documents.
- Routes bind those services directly through `documentRoute`, which adapts an
  effect to GET/HEAD and strips visitor state. There is no per-feature handler
  layer.

Pure projections stay pure functions: `homeHead`, `experienceHead`,
`homeJsonLd`, `buildSitemapXml`, `buildLlmsTxt`, `buildExperienceMd` and their
neighbours take their inputs and return their output. They do not read a service,
recover a failure or call `translateFor`.

The translator is an explicit parameter. A request resolves one `Translation`
(`{ preferredLanguage, translate }`) at the head/route boundary and threads it
through the builders. A machine-readable surface uses a source projection, which
passes `translateSource` instead (ADR-0002).

### Exception: components

React components may resolve the request language themselves because the root
loader has primed the dictionary before they render. That is a UI convenience at
the rendering boundary, not a projection.

## Consequences

- A projection's output depends only on its arguments, so its tests need no
  service layer and can pass a translator directly.
- One head carries one language throughout; builders cannot silently mix a
  Polish translator with English source copy.
- The number of services is the number of distinct runtime responsibilities, not
  the number of documents: three discovery documents share one service, four
  Markdown twins share one catalogue.
- Adding a document means adding a projection plus a route binding, not a new
  service or handler wrapper.

## Revisit trigger

Revisit if a projection needs I/O to stay correct, or if a service boundary
starts leaking format-specific response construction back into the routes. Keep
the rule that a pure builder is testable without a runtime; that is the property
this ADR protects.
