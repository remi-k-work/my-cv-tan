# Spec: One response envelope seam for machine-readable documents

**Status:** resolved (tickets 01–04 implemented and reviewed)
**Source:** improve-codebase-architecture review (candidate 1), grilling session rounds 1–3, all settled.

## Problem Statement

The site publishes six machine-readable documents (three Markdown Twins and three Discovery
documents), and every one of them must arrive with the same HTTP policy: fixed English, no `Vary`,
public cache, the right indexing directive, the right `Link` header set, and a `Content-Location`
naming itself. Today that policy is stated seven times — once per response constructor — so a
change to the cache or indexing rules means finding and editing four near-identical functions and
trusting an integration test that loops over five constructors to catch a drift. The developer
maintaining the machine surfaces cannot point at one place and say "the response policy lives
here", and no type or seam enforces that a surface picks the right envelope for its document.

## Solution

One seam — a single constructor — derives the entire response envelope from two arguments that
name the document: its **kind** and its **outcome**. The seven constructors collapse into it. A
caller passes only what only it knows: the body, and the page-specific facts a document carries
(the canonical it names, the location it answers at). Status, content type, language, cache,
indexing, `Retry-After`, link composition and self-reference filtering all derive from kind ×
outcome inside the seam. The negotiated HTML documents keep their own header builder — that family
varies on locale per request and returns headers rather than a Response — so the seam serves the
machine documents only.

## User Stories

1. As the developer maintaining the machine surfaces, I want the response policy stated in one
   module, so that changing the cache or indexing rules is a one-place edit.
2. As the developer, I want each surface to name its document rather than assemble headers, so
   that adding a document is one call, not one new function.
3. As the developer, I want a document's envelope derived from its kind and outcome, so that a
   surface can publish the wrong envelope only by naming the wrong document.
4. As the developer, I want the "discovery documents never link themselves" rule inside the seam,
   so that no surface can publish a self-referencing `Link` header.
5. As the developer, I want the English-source, no-`Vary` guarantee enforced by construction, so
   that the enforcement test asserts it once through the seam instead of enumerating five
   constructors.
6. As the developer, I want every existing document to receive a byte-identical envelope after the
   fold, so that the existing suite proves the change with no new assertions.
7. As the developer, I want the seam to carry the full kind × outcome matrix, so that a future
   document that must 404 or go unavailable is one call, not a new function.
8. As the developer, I want the response kinds named after the domain's own concepts, so that the
   seam reads in the glossary's language rather than HTTP jargon.
9. As a future agent, I want one constructor to read when answering "what headers does a Twin
   send?", so that the answer is found in one module instead of reconstructed from four functions.
10. As the reviewer of a new surface, I want the policy knowledge to live outside the feature, so
    that a new Discovery document cannot quietly invent its own cache rules.

## Implementation Decisions

- **One constructor replaces seven.** The per-document response constructors collapse into a
  single constructor that takes an options object: kind, outcome, body, and the page-specific
  optional facts. Named fields, not positional arguments, so each call site reads as the document
  it is and per-kind optionality is visible in the type.
- **Kind vocabulary, three values by media family.** `twin`, `txt`, `xml`. The kind drives the
  content type and the indexing policy. The glossary's concepts map onto the values: `twin` is a
  **Twin**, `txt` and `xml` are **Discovery documents**. The kind is a value, not a passed-in
  media type — a caller passing its own content type would hand media knowledge back to each
  surface, which is the leak being closed.
- **Outcome vocabulary, three values, reusing the glossary's fallback names.** `ok` (200),
  `unavailable` (503), `notFound` (404). Status, cache policy, indexing directive and `Retry-After`
  derive from outcome × kind in one place. `notFound` is offered for every kind even though only
  Twins 404 today, because the outcome policy is kind-independent and encoding today's coincidence
  would make a future 404 a new function.
- **Callers pass only what only they know.** Body, plus for Twins the canonical the document
  names, plus the optional content location a document answers at. The seam derives everything
  else: status, content type, fixed English, the absence of `Vary`, cache policy, indexing
  directive, `Retry-After`, the AI-index link set, self-reference filtering (a discovery document
  that is itself the index links no sibling), and, for Twins, the canonical-plus-index link
  composition.
- **The negotiated HTML family stays separate.** The HTML header builder keeps its own interface:
  it returns a header record for a route callback rather than a Response, varies on locale, and is
  consumed by exactly one caller. Folding it into the seam would add a branch for a caller that
  doesn't want a Response.
- **The seam reuses the existing directive constants** rather than re-literaling header values, so
  the head-side importers and the machine documents keep one source for the same strings.
- **Kind and outcome are string-literal unions**, plain values, not branded types or enum objects:
  these are values read, not composed, which is where this repo's idiom rules prefer plain
  TypeScript.
- **The unavailable document bodies stay with their surfaces** (the sitemap error XML, the index
  unavailability prose, the Twin unavailable document): they are prose about a specific document,
  not envelope policy.
- **Out of the fold's scope: the HTML outage transformer.** It downgrades an already-negotiated
  HTML response — a different family whose input is a Response, not a body to envelope — and keeps
  importing the shared directive constants. It does not route through the seam.

## Testing Decisions

- **Good tests here assert external behavior through the highest seam.** The tests that matter
  assert the responses the machine routes actually serve, and the headers they carry, not the
  constructor's internals.
- **Byte-identical envelopes.** Every existing production call must produce a byte-identical
  envelope after the fold, so the existing suite — the cross-surface enforcement test, the
  discovery-documents route tests, the twin-route tests, the HEAD-parity tests — proves the change
  with no new behavioral assertions. Any difference is a bug in the fold.
- **The enforcement loop becomes a matrix walk.** The test that currently builds one response per
  constructor to assert the English-and-no-`Vary` guarantee iterates the seam's used cells instead
  (every kind × outcome pair that has a caller), asserting the shared invariants once per cell. A
  new document kind joins the assertion by existing.
- **Prior art:** the localization-enforcement test (guarantee assertions), the discovery-documents
  test (per-document envelopes over the real runtime), the twin document-routes test (per-document
  envelopes plus 404/HEAD parity), the cross-surface identity test (advertised URL vs
  `Content-Location`).

## Out of Scope

- The negotiated HTML response family and its header builder.
- The HTML outage transformer (see above).
- The captcha feature's separate cache policy.
- Consolidating the two machine-document services behind a registry (a separate candidate; it
  reopens a recorded ADR's service enumeration and has less remaining friction).
- Any change to document bodies or to the head/JSON-LD policies.

## Further Notes

- No glossary addition is needed: `twin`, `txt`, `xml` land on **Twin** and **Discovery document**,
  both already defined; the outcome values land on **Unavailable fallback** and **Not-found
  fallback**.
- The repo's recorded decisions (services own effects, projections stay pure; Effect where a value
  is composed, plain TypeScript where it is read) are respected: the seam is pure response
  construction in the module that already owns it, and the services keep owning the document
  pipelines around it.
- Order settled in grilling: build the seam beside the constructors it replaces, migrate the seven
  production call sites, delete the constructors, migrate the test call sites and the enforcement
  loop — one change, type-checked between the seam existing and the old constructors disappearing.
- Verification gate: type-check, full test suite, lint — all green before the change is done.