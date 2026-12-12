# Close the structured-data graph boundary

Status: implemented
Date: 2026-12-12
Scope: Simplify JSON-LD assembly around the entities actually published by page graphs.

## Problem Statement

`structured-data.ts` exposes both a generic `structuredDataGraph(nodes)` serializer and a `completeStructuredDataGraph(translate, pageNodes)` wrapper. Only the wrapper has a production consumer; the generic export and its anonymous top-level node support exist for one implementation-focused test. Every real top-level page, site, collection, organization, role, breadcrumb, and contact node already has a string `@id`.

The extra API and numeric fallback keys obscure a useful invariant: top-level graph entities are identified and shared entities merge by that identifier. Nested JSON-LD objects do not need the same constraint.

## Solution

- Expose one `structuredDataGraph(translate, pageEntities)` entry point that adds the site entities and serializes the complete graph.
- Model top-level graph entities as JSON-LD nodes with a required string `@id`, while leaving nested nodes unchanged.
- Merge identified entities in first-occurrence order with a request-local `Map<string, JsonLdEntity>`; retain top-level `undefined` filtering.
- Remove the test-only generic serializer and anonymous-node test. Existing real-page tests continue to cover shared-person merging, entity order, empty fields, and graph decoding.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
