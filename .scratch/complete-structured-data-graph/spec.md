# Let the Structured-data graph publish a complete graph

Status: implemented
Date: 2026-12-11
Scope: Deepen the existing page-graph module so its public interface returns the complete **Structured-data graph** published by the **Page head**. Move site-first composition and shared-entity merging behind that interface, test real composition through it, and preserve every published value.

## Problem Statement

A maintainer working on a **Structured-data graph** cannot treat the page-graph module as the whole graph. Its current interface returns only page-specific nodes. The **Page head** must also know to prepend the site entities and pass the combined nodes through the merge exactly once.

That composition is a real invariant: omitting the site entities leaves references to the site and person unresolved; changing their order changes the published graph; merging incorrectly can lose page-specific person relationships or duplicate shared entities. The focused tests currently exercise page-specific nodes and generic merging separately, so they do not directly prove the complete composition from real **Page identity** and page content.

The published output is correct. The friction is locality and testability: complete-graph knowledge sits in the **Page head**, away from the module whose name and domain responsibility identify the **Structured-data graph**.

## Solution

Deepen the existing page-graph module so `pageGraph` returns the complete publishable **Structured-data graph**. Its inputs remain the current **Page identity**, **Localizer**, and page content. Behind the same input interface, it composes site entities first and page-specific entities second, then performs the existing shared-entity merge exactly once.

The **Page head** asks for the complete graph and places it in the **Negotiated HTML** metadata. It no longer assembles node arrays or selects the merge step. Site-entity construction becomes private to the lower-level structured-data module rather than remaining visible solely for the **Page head** and tests.

Page-graph behavior tests cross the deepened `pageGraph` interface and inspect the resulting `@graph`. A real-composition case proves that site entities retain their order and that page-specific person relationships merge into the site person without losing site facts. The focused generic merge test remains at the lower-level merge seam.

All published JSON-LD, **Page head** output, URLs, translations, node order, and entity relationships remain unchanged.

## User Stories

1. As a structured-data maintainer, I want one module to return the complete **Structured-data graph**, so that I can reason about the published graph without reconstructing it from callers.
2. As a **Page head** maintainer, I want to request the complete graph directly, so that I do not need to know its internal node assembly rules.
3. As a structured-data maintainer, I want site-first ordering owned by the graph implementation, so that callers cannot accidentally publish a different entity order.
4. As a structured-data maintainer, I want shared-entity merging owned by the graph implementation, so that every page performs the merge exactly once.
5. As a structured-data maintainer, I want site entities included by the graph itself, so that references to the website and person cannot be left dangling by a caller omission.
6. As a test author, I want to test complete graphs through the same interface the **Page head** uses, so that tests exercise the behavior actually published.
7. As a test author, I want real page content in the composition test, so that the integration between site entities and page-specific entities is proved rather than simulated only with synthetic nodes.
8. As a test author, I want page-specific graph assertions to remain focused, so that employment, portfolio project, education, contact, and overview behavior stays easy to diagnose.
9. As a test author, I want a separate generic merge case, so that anonymous-node separation and first-occurrence ordering remain pinned independently of page-specific fixtures.
10. As a code reviewer, I want the existing cross-surface tests to remain valid without expectation changes, so that the refactor demonstrates frozen published output.
11. As a search consumer, I want the same connected entities and relationships as before, so that the refactor does not alter how the portfolio is understood.
12. As a localization maintainer, I want the existing **Localizer** flow preserved, so that negotiated JSON-LD prose continues to follow the current **Page identity**.
13. As a routing maintainer, I want route-owned **Page addresses** left untouched, so that canonical identity and fallback behavior retain their settled ownership.
14. As a maintainer, I want site-entity construction hidden behind the composition, so that the lower-level module exposes only behavior its callers still need.
15. As a future contributor, I want no additional graph module or dispatch registry, so that understanding the graph does not require another lookup or pass-through.
16. As a future contributor, I want the graph projection to remain pure, so that focused tests need no Effect runtime or request setup beyond the existing translation fixtures.
17. As a reviewer, I want the unrelated **Page address** cast excluded from this work, so that the change remains limited to the approved architectural candidate.
18. As a maintainer, I want all existing page-graph behavior preserved while tests move to the deeper interface, so that the refactor improves locality without weakening coverage.

## Implementation Decisions

- Modify the existing page-graph module rather than introducing a new module.
- Keep the exported `pageGraph` inputs unchanged: the combined **Page identity** and **Localizer** value, plus the existing page-content union.
- Change the exported `pageGraph` result from page-specific nodes to the complete JSON-LD object consumed by the **Page head**.
- Retain the existing page-type dispatch as a private page-specific node builder. Overview, education, contact, and **Experience** graph decisions stay in that builder.
- Compose the complete graph in this order: site entities, page-specific entities, then the existing merge. Do not perform a second merge elsewhere.
- Construct site entities with the translator from the supplied **Page identity** and **Localizer** input, preserving the current negotiated prose.
- Keep the generic JSON-LD types, image projection, merge implementation, and site-entity definitions in the lower-level structured-data module.
- Make site-entity construction private to that lower-level module. Its current external callers move to the complete `pageGraph` interface.
- Preserve the dependency direction from the page-graph module to the lower-level structured-data module. Do not reverse it and create a cycle through the existing image projection.
- Simplify the **Page head** so its JSON-LD metadata contains the value returned by `pageGraph`; remove its direct site-entity and merge composition.
- Preserve first-occurrence entity order, merging by shared `@id`, separation of anonymous nodes, omission of undefined fields, and all current page-specific graph behavior.
- Preserve the existing **Page identity** derivation and route-owned **Page address** flow. Do not change the page-content or address-pairing types.
- Keep the implementation pure in accordance with ADR-0003. Add no Effect runtime dependency, state, caching, or request awareness.
- Follow ADR-0004 for implementation idioms; this candidate does not require changing the existing composition style.
- Add no glossary term or ADR. **Structured-data graph** already names the concept, and ADR-0003 already records the relevant architectural trade-off.

## Testing Decisions

A good test asserts published behavior through the interface its caller uses. The primary test seam is therefore the complete `pageGraph`: provide **Page identity**, **Localizer**, and page content, then inspect the returned `@graph`. Tests should assert externally visible entities, relationships, order, and copy rather than private helper calls.

- Move the existing page-graph behavior tests to the complete `pageGraph` result. A focused test helper may select `@graph` so the existing page-specific assertions remain readable.
- Preserve the existing cases for validated **Experience** links, creative-work selection, empty collections, employer relationships, normalized role names, and full education descriptions.
- Adjust shared-person assertions to allow the site facts now present in the complete graph while continuing to pin the page-specific relationship under test.
- Replace the direct site-entity test with real-composition assertions through `pageGraph`.
- Add a contact-page composition case proving that website and person site entities precede the contact entities and that the contact relationship merges into the existing person without losing its name, description, identity, or original position.
- Let the existing education case prove the same complete-graph seam for `alumniOf`; do not add a redundant second composition test unless implementation exposes a distinct risk.
- Retain the lower-level generic merge test with synthetic nodes for shared `@id` merging, undefined-field handling, anonymous-node separation, and first-occurrence order.
- Leave cross-surface identity, route-surface, and **Page head** expectations unchanged. Their continued passage is the frozen-output proof across **Negotiated HTML**, **Twins**, sitemap, and **AI index**.
- Use the existing translation initialization, localizer, head, and fixture helpers. Add no parallel fixture setup or test-only production interface.
- Verify with the focused page-graph tests, the complete test suite, type-checking, linting, translation validation, translation-catalog checking, the production build, and the whitespace diff check.

## Out of Scope

- Changing any published JSON-LD value, entity type, entity order, translation, URL, metadata tag, or link.
- Changing the inputs to `pageGraph`, the page-content union, **Page identity**, **Page address**, or the route-owned address contract.
- Removing or redesigning the existing static-address cast in the **Page head**.
- Changing loaders, route heads, fallbacks, language negotiation, **Localizer** resolution, or translation catalogs.
- Adding a new graph module, a page-type registry, a path registry, or another dispatch interface.
- Reversing the dependency between page-specific graph construction and the lower-level structured-data module.
- Making pure graph projections effectful or adding runtime state.
- Changing **Twins**, **Discovery documents**, the **AI index**, sitemap serialization, or Machine document response handling.
- Consolidating **Experience** projections, changing **Static page** projections, or revisiting decisions recorded in ADR-0005, ADR-0006, and ADR-0007.
- Creating a glossary entry or ADR for this local, reversible refactor.
- Implementation before this spec is approved and its implementation tickets are created.

## Further Notes

- This was the only candidate from the 2026-12-11 architecture review to survive the deletion test. The other suggestions either added pass-throughs, widened consumer inputs with unused facts, duplicated settled dispatch, or conflicted with intentional consumer-local decisions.
- The deletion-test argument is specific: complete-graph assembly knowledge currently lives in the **Page head** and indirect integration tests. Deepening `pageGraph` concentrates that knowledge in the module responsible for the **Structured-data graph**.
- The lower-level generic merge test remains useful as an internal seam. It does not replace the new real-composition proof, and the real-composition proof does not need to duplicate every synthetic merge case.
- ADR-0001's single-canonical policy, ADR-0002's English-only Machine documents, ADR-0003's pure projections, ADR-0004's implementation idioms, ADR-0005's Machine document families, ADR-0006's explicit language reads, and ADR-0007's route-owned **Page addresses** remain unchanged.
