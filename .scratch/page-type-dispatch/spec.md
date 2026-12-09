# Page type dispatch for Page head and Structured-data graph

Status: implemented
Date: 2026-12-09
Scope: Replace the four Page head builders and four Structured-data graph builders with one Page type dispatch in each module. Promote **Page type** into the domain model. Published metadata, JSON-LD, URLs, copy, statuses, headers, Twins, discovery documents, and fallbacks stay unchanged.

## Problem Statement

The **Page head** and the **Structured-data graph** each expose four builders, so every route caller must know which builder to call and which input shape that builder accepts. The Page head additionally imports all four graph builders and decides which one to call. The graph module's private page-node input spans eleven fields and carries a separate schema.org page-node taxonomy, while Static pages carry their own `overview | education | contact` taxonomy and loader data carries `list | experience`. There is no shared **Page type**.

The published behavior is correct. The problem is locality and leverage: adding a page type requires coordinated edits in routes, Page head, graph selection, and three test files, and the two dispatch surfaces can drift. The Page address work made this cheaper to fix because the canonical and Twin facts are now stable and localizer-free, so dispatch can consume one **Page identity** without rebuilding address facts.

## Solution

Add **Page type** as the domain taxonomy shared by the two dispatch points:

- `StaticPageType` names the three Static page kinds, and `PageType` adds an Experience page.
- One exported `pageHead(input: Localized<PageHeadPage>)` replaces the four Page head builders. `PageHeadPage` is the four-variant content union keyed by Page type. The existing four builders become implementation.
- One exported `pageGraph({ identity, content })` replaces the four Structured-data graph builders. `PageGraphContent` is the matching four-variant content union. The graph module owns page-node type mapping, breadcrumb, `mainEntity`, primary image, collections, employer nodes, school nodes, and contact-point assembly.
- Routes describe the page they loaded by Page type and content; they no longer name head builders or graph builders.

This is behavior-preserving. Published output, URLs, copy, translation catalogs, statuses, headers, canonical URLs, robots policy, fallback bodies, and all JSON-LD field values remain the same. No ADR is added because this is a reversible in-process refactor with no surprising trade-off. **Page type** is added to `GLOSSARY.md`.

## User Stories

1. As a visitor, I want every page to publish the same metadata, canonical link, Twin link, and structured data as before, so that the refactor is invisible to me.

2. As a search engine, I want each Page type to keep its page node type, breadcrumb, and `mainEntity`, so that the graph I index does not change.

3. As an AI fetcher, I want the Twins, sitemap, and **AI index** to stay unchanged, so that citations keep resolving.

4. As a maintainer, I want one **Page type** taxonomy shared by Page head and Structured-data graph, so that the two dispatch points cannot disagree about which page they describe.

5. As a maintainer, I want routes to pass the page content they loaded, so that they do not import a builder per page type.

6. As a maintainer, I want adding a Page type to add one union variant and one dispatch case per module, so that it does not add a new public builder.

7. As a maintainer, I want the Page head to own social-card image choice and graph selection, so that routes do not encode Surface policy.

8. As a maintainer, I want the graph module to own page-node mapping and assembly, so that the private eleven-field input vocabulary and schema.org page-node taxonomy do not leak into callers.

9. As a maintainer, I want Experience graph content to carry the Experience and its screenshot explicitly, so that graph selection does not depend on a widened Page identity.

10. As a maintainer, I want **Page type** to stay a dispatch input, not a published identity fact, so that JSON-LD and **Page identity** do not gain a field consumers did not ask for.

11. As a test author, I want the graph suite to cross `pageGraph` and the head suite to cross `pageHead`, so that tests use the same interfaces as callers.

12. As a test author, I want the cross-surface identity suite to remain the agreement seam, so that one existing high seam still proves Page head and graph agree with Twin, sitemap, and AI index.

13. As a test author, I want no new test file, so that the change adds no second seam for the same behavior.

14. As a reviewer, I want all published output frozen, so that this refactor hides no SEO/GEO behavior change.

15. As a future contributor, I want no Effect service, registry, or new ADR for this dispatch, so that pure selection stays plain TypeScript.

## Implementation Decisions

- Add `StaticPageType` and `PageType` to `domain/models.ts`. `StaticPageType` is `"overview" | "education" | "contact"`; `PageType` is `StaticPageType | "experience"`. `domain/pages.ts` imports `StaticPageType`, removes its local declaration, and uses it for `StaticPageProjection.type` and `StaticPageSettings.type`.

- Add **Page type** to `GLOSSARY.md`. Do not add it to `PageIdentity`; it selects a Page head and graph, but it is not published as identity or JSON-LD.

- Export `PageHeadPage` from `page-heads.ts` as the four-variant content union:
  - `overview` carries `experienceList`;
  - `education` carries `educationList`;
  - `contact` carries no content field;
  - `experience` carries `experience`.

- Export one `pageHead(input: Localized<PageHeadPage>)` from `page-heads.ts`. It dispatches on Page type and owns:
  - Static page identity through `staticPage(path, localizer)`;
  - Experience identity through `experiencePageIdentity(experience, input)`;
  - the global social image for Static pages and the Experience social image for Experience pages;
  - `"website"` for Static pages and `"article"` for Experience pages;
  - the `pageGraph` call and its content;
  - the page's title, description, robots, social-card metadata, canonical link, Twin link, and **Structured-data graph**.

- Rename the existing private head assembler currently called `pageHead` to `buildPageHead` so the public dispatcher has an unambiguous name. Remove the `homeHead`, `educationHead`, `contactHead`, and `experienceHead` exports. Do not keep compatibility aliases; a second dispatch path would defeat the seam.

- Export `PageGraphContent` from `page-graphs.ts` as the four-variant content union. The Experience variant carries both `experience` and `screenshot` as **Image facts**. Export one `pageGraph({ identity, content })` taking a `Localized<PageIdentity>` and a `PageGraphContent`.

- `pageGraph` dispatches to private builders that preserve all current graph behavior: page node type, breadcrumb, `mainEntity`, `primaryImageOfPage`, `relatedLink`, `hasPart`, Experience collections, employer organization and employee role, education organizations and alumni edge, and contact point. Rename the private page-node helper currently called `pageGraph` to `pageNodes` to avoid colliding with the public dispatcher.

- Stop exporting `homeGraph`, `educationGraph`, `contactGraph`, and `experienceGraph`. Their input shapes collapse into the dispatch implementation. The private `PageGraphInput`, `PageGraphIdentity`, and `PageNodeType` vocabulary may stay internal or be folded away, but it must not shape the public interface.

- The Page head and graph content unions differ deliberately: the graph Experience variant also carries the screenshot. Page head sources the screenshot from `experiencePageIdentity` and places it in graph content. Do not change `ExperiencePageIdentity` or its consumers.

- Routes pass Page type plus the content they already loaded:
  - `{-$slug}.tsx` maps loader `"experience"` to Page type `"experience"` and loader `"list"` to Page type `"overview"`; its `runRouteHead` canonical still comes from `experiencePageAddress` or `staticPageAddress`.
  - `education.tsx` passes `type: "education"` with `educationList`.
  - `contact.tsx` passes `type: "contact"`.

- Update the direct head call sites in `page-heads.test.ts`, the cross-surface identity suite, the route-surface suite, and the Twin-route suite. Their published assertions stay unchanged; only the interface call changes.

- Do not change `runRouteHead`, `PageData`, loader discriminators, data RPC entries, `DocumentHead` language resolution, the root head, robots policy, fallbacks, the social-card serializer, site nodes, URLs, copy, translation catalogs, statuses, headers, Twin bodies, sitemap output, AI index output, or JSON-LD field values.

- Do not add an Effect service, Layer, runtime dependency, path registry, shared Machine document runner, or new ADR. ADR-0003, ADR-0004, ADR-0005, ADR-0006, and ADR-0007 remain unchanged.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. For this change, those seams are `pageHead` and `pageGraph`; the feature seam remains the existing cross-surface identity suite.

### Graph seam

Rewrite `page-graphs.test.ts` around `pageGraph` for all four Page types. Keep the existing assertions for:

- page node type mapping: `overview` to `ProfilePage`, `education` to `CollectionPage`, `contact` to `ContactPage`, and `experience` to `WebPage`;
- repository validation and absence of JavaScript URLs;
- distinct related links for projects and employment;
- no empty collections or collection nodes;
- omission of the social-card image from Static page graphs;
- authored person as publisher and real employer organizations;
- Experience role normalization;
- education descriptions with normalized whitespace;
- unchanged `siteNodes` output.

The helper builds one localized Page identity and supplies the content variant per Page type. It no longer calls a builder per page family.

### Page head seam

Rewrite `page-heads.test.ts` around `pageHead` for all four Page types. Keep the complete home social-card assertion and the localization sentinels, including the Experience role, project copy, and screenshot alt text.

### Agreement seam

Update the cross-surface identity suite call sites only. Its assertions stay unchanged: Page head canonical, Twin link, `og:url`, JSON-LD page node, and Twin document still agree with the Page address for every Static page and the sample Experience. The Static page table supplies the correct content variant per path; the Experience case uses `type: "experience"`.

Update direct head calls in the route-surface and Twin-route suites without changing their published expectations.

No new test file is added.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check` (no copy or translation-catalog moves)
- `npm run build`
- `git diff --check`

## Out of Scope

- The other architecture candidates: narrowing **Page identity** beyond sourcing its canonical type, making a **Discovery entry** module, and deriving `PageData` from `Data`.
- Changing published metadata, JSON-LD values, URLs, copy, translation catalogs, statuses, headers, canonical URLs, robots policy, fallback bodies, Twins, sitemap, or AI index.
- Changing `runRouteHead`, `PageData`, loader discriminators, data RPC entries, or the negotiated-language rule. ADR-0006 remains unchanged.
- A shared Machine document runner or path-keyed registry. ADR-0005 remains unchanged.
- Adding **Page type** to **Page identity**, JSON-LD, the sitemap, the AI index, or Twin facts.
- Renaming `overview` to `home`, changing Static page paths, or adding a page type.
- Adding an Effect service, Layer, runtime dependency, or new ADR.
- Reopening the **Page address** glossary entry, ADR-0007, or the completed Page address spec.
- Implementing a ticket before this spec and its ticket breakdown are approved.

## Further Notes

- **Page type** is a dispatch taxonomy, not a published fact. This is why it lives in `domain/models.ts` beside the projections but is not added to `PageIdentity`.

- The two content unions are separate because Page head needs to choose a social image and Open Graph type, while the graph needs the screenshot only for an Experience. Page head owns that adaptation.

- Keeping the four graph builders private preserves locality and keeps the diff reviewable. Deleting them is not required once they are implementation behind `pageGraph`.

- The public dispatcher is named `pageGraph`; the private page-node helper becomes `pageNodes`. This avoids shadowing and makes the assembly unit explicit.

- Revisit if a Page type needs a different identity source, if a caller needs a graph without a Page head, or if a third Surface starts selecting graph builders independently.
