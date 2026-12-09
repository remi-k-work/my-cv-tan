# Page address seam for canonical and Twin facts

Status: ready-for-agent
Date: 2026-12-09
Scope: Introduce a language-invariant **Page address** projection and make **Page head**, the Twins, sitemap, **AI index**, the **Unavailable fallback**, and the cross-surface contract consume it. Published URLs, copy, statuses, headers, and **Machine document** bodies stay unchanged.

## Problem Statement

The glossary defines **Page identity** as the **Canonical URL**, title, description, and language a page publishes. A **Page head**, its **Twin**, the sitemap, and the **AI index** also need the page's canonical path and **Twin** path. Those address facts are currently carried in several projections with different shapes:

- **Experience page reference** carries path, **Canonical URL**, Twin path, title, and language, so it cannot serve a localizer-free consumer without also carrying copy it does not publish.
- **Static page projection** carries path and Twin path beside **Page identity**, so Static pages and Experiences describe the same address facts differently.
- The sitemap and the Twins read fixed settings directly or rebuild absolute URLs from paths.
- The cross-surface identity suite rebuilds Static Twin URLs by hand.

The published behavior is correct. The problem is locality: one address fact has several derivations, and a change to a canonical or Twin convention can require coordinated edits in unrelated modules. The **Experience page reference** cannot be the shared seam because it is localized; making the sitemap use it would force a **Localizer** into a document that never translates a title.

## Solution

Introduce **Page address** as the language-invariant **Source projection** of a page's address facts: canonical path, **Canonical URL**, **Twin** path, and **Twin URL**.

- A shared page-address domain module owns the type and the pure pairing from the two paths to their absolute URLs.
- Each page family keeps its own constructor beside its path convention: a Static page constructor reads the authored Twin path from the fixed settings, and an Experience constructor derives both paths from the Experience slug.
- **Experience page reference** becomes a Page address plus localized title and language. **Experience listing** reads its Twin URL from that reference instead of recomputing it.
- **Static page projection** composes a Page address with **Page identity** and the localized Static page copy.
- **Page head** takes the Page address; its canonical link, `og:url`, and Twin link come from the address.
- The Twins lifecycle, sitemap, **AI index**, **Unavailable fallback**, and cross-surface contract consume the address where it owns the fact.

This is behavior-preserving. Published **Negotiated HTML**, **Twin**, and **Discovery document** output, URLs, copy, statuses, headers, canonical URLs, robots policy, and fallback bodies remain the same. ADR-0007 records the decision and why the address stays localizer-free.

## User Stories

1. As a visitor, I want the **Canonical URL** and **Twin URL** of a page to stay the same in every language, so that citations and machine links do not change when I switch languages.

2. As a search engine, I want the **Canonical URL** in the **Page head**, sitemap, and **Twin** to agree, so that I index one stable HTML address.

3. As an AI fetcher, I want the **AI index** to advertise the same **Canonical URL** and **Twin URL** as the **Page head**, so that I can cite the page correctly.

4. As a maintainer, I want one **Page address** projection for both **Static pages** and **Experiences**, so that I do not maintain parallel address derivations.

5. As a maintainer, I want the Static page constructor to read the authored Twin path, so that the home `/index.md` exception stays explicit rather than becoming a rule.

6. As a maintainer, I want the Experience constructor to take only a slug, so that address construction does not depend on the Experience dataset.

7. As a maintainer, I want the sitemap to stay localizer-free, so that listing pages does not translate titles it never publishes.

8. As a maintainer, I want the Twins lifecycle to stay localizer-free, so that **Machine documents** do not acquire a **Localizer** they never use.

9. As a maintainer, I want the **Page head** to take the Page address, so that its canonical link and `og:url` cannot drift apart.

10. As a maintainer, I want the social card to carry only social facts, so that the address is the one canonical source in the head.

11. As a maintainer, I want **Page identity** to keep its four glossary facts, so that the address work does not widen it with Twin facts.

12. As a maintainer, I want **Static page projection** to compose both **Page identity** and Page address, so that a Static page publishes one coherent set of facts.

13. As a maintainer, I want **Experience page reference** to compose a Page address with localized title and language, so that the experience-facing projection stays a composition rather than a parallel address.

14. As a maintainer, I want **Experience listing** to read the **Twin URL** from the reference, so that it stops recomputing an address fact.

15. As a maintainer, I want the served **Twin** to take a Page address, so that the success canonical and the `Content-Location` come from one source.

16. As a maintainer, I want a valid unknown Experience **Twin** to keep its `Content-Location`, so that the 404 still names the queried Twin.

17. As a maintainer, I want malformed or nested **Twin** paths to keep no `Content-Location`, so that the route does not fabricate an address it cannot represent.

18. As a maintainer, I want the **Unavailable fallback** to take a **Canonical URL**, so that it no longer absolutizes a bare route path.

19. As a maintainer, I want both link builders to take absolute URLs, so that the Page address module owns the last path-to-URL conversion for canonical and Twin links.

20. As a test author, I want the cross-surface identity suite to consume the Page address, so that one existing high seam proves all **Surfaces** agree.

21. As a test author, I want the home Twin exception to be exercised by the existing Static page loop, so that I do not need a second test seam.

22. As a test author, I want the address facts to be asserted as language-invariant, so that a future **Localizer** cannot leak into the address.

23. As a reviewer, I want all published URLs, copy, statuses, headers, and **Machine document** bodies to stay unchanged, so that this refactor hides no SEO/GEO behavior change.

24. As a future architect, I want ADR-0007 to record why the address is localizer-free, so that a future edit does not replace it with the title-carrying reference.

25. As a future contributor, I want no path-keyed registry, so that adding a page family uses a constructor beside its path convention rather than a new table entry.

26. As a future contributor, I want no Effect service for the Page address, so that pure builders and tests do not need a runtime.

## Implementation Decisions

- Add a `page-addresses` domain module exporting `PageAddress<Path extends string>` and the pure pairing `pageAddress(path, twinPath)`. A Page address has four readonly facts: `path`, `canonical`, `twinPath`, and `twinUrl`. `canonical` and `twinUrl` are absolute; `path` and `twinPath` are relative. `canonical` stays the field name rather than `canonicalUrl`, matching **Page identity** and every existing canonical consumer.

- Page address is a **Source projection**: it is language-invariant and carries no **Localizer**. It is plain TypeScript, not an Effect service: no `Context.Service`, Layer, runtime, failure channel, or validation schema. The module depends only on the URL codec and imports no page or experience model, so it cannot create a cycle.

- The Page address type is generic over its path type and carries no page-family discriminant. `PageAddress<StaticPagePath>` preserves the Static page literal; Experiences use `PageAddress<string>`.

- Add `staticPageAddress(path)` to the Static page domain. It reads the authored `twinPath` from the fixed settings and returns a Page address; it does not derive Twin paths from a rule. `staticPage` spreads those address facts and keeps the localized title, lead, description, type, and language. `StaticPageProjection` extends both **Page identity** and `PageAddress<StaticPagePath>`; the shared `canonical` is the same fact.

- Add `experiencePageAddress(slug)` to the Experience page identity domain. It takes only the slug and derives the canonical and Twin paths through the experience path codec. `experiencePageReference` composes it with the localized title and language. `ExperiencePageReference` extends `PageAddress<string>`; `ExperiencePageIdentity` keeps its description, Experience value, and screenshot facts. `experienceListing` reads `reference.twinUrl` instead of calling the URL codec.

- `PageIdentity` keeps title, description, and language, and sources its `canonical` declaration from the Page address type rather than declaring a second string. It does not gain Twin facts.

- **Page head** takes a Page address and a social card. The social card drops `canonical`; it carries title, description, language, image, and Open Graph type. The social-card serializer takes the address so `og:url` comes from `address.canonical`. The page-head builder uses `address.canonical` for the canonical link and `address.twinUrl` for the Twin link.

- `canonicalLink` and `twinLink` both take absolute URLs. `twinLink` no longer calls the URL codec. The link tag shape is unchanged.

- `serveTwin` takes a Page address and an effect that yields an optional **Twin**. It uses `address.canonical` for the success canonical and `address.twinUrl` for `Content-Location` on success, 404, and 503. The private `{ twin, canonical }` pairing disappears because the address now carries the canonical.

- Static Twins compute the Page address once from the Static page path. The Experience Twin computes `experiencePageAddress(slug)` from the parsed Twin slug before reading the Experience dataset, so a valid unknown slug still has a 404 `Content-Location`, while malformed or nested paths still have none.

- Sitemap entry construction takes the address facts it needs, `path` and `canonical`, instead of a bare path. **Static pages** and **Experiences** supply a Page address; **Downloadable documents** supply their own path and **Canonical URL** because they are not pages and have no **Twin**. Crawl-policy filtering and deduplication keep using `path`; `<loc>` uses `canonical`; images stay explicit.

- The **AI index** reads `staticPageAddress(path)` for Static page links and the Experience listing for Experience links. Its labels and `indexSummary` stay read from the fixed settings; it does not call the full Static page projection just to obtain addresses. It remains English-only.

- `RouteHeadSpec.pagePath` becomes `canonical`. The **Unavailable fallback** takes the **Canonical URL** directly and no longer calls the URL codec. Route definitions pass the canonical from `staticPageAddress` or `experiencePageAddress`; the index route uses the home Static address for the list case and the Experience address for the slug case.

- Do not change `Data`, `PageData`, the data RPC entries, `DocumentHead` language resolution, the root head, robots policy, **Structured-data graph** shapes, or the Machine document response envelope.

- Do not add a path registry or a shared Machine document runner. ADR-0005 remains unchanged.

- Do not add an Effect service for the Page address. ADR-0003 keeps pure projections pure, and ADR-0004 keeps plain TypeScript where a value is read.

- Do not add `hreflang`, a second canonical URL, a localized address, or a Page address for **Downloadable documents**.

- **Page address** is already defined in `GLOSSARY.md`; ADR-0007 records the decision. Do not reopen either in this pass.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. For this change, that is the address facts published by the **Page head**, **Twin**, sitemap, and **AI index**, not the private composition inside the Page address module.

### One feature seam

Use the existing cross-surface identity suite as the single feature seam. It already drives **Page heads**, Twin builders, sitemap, **AI index**, **Structured-data graph**, and headers for all three **Static pages** and an **Experience**. Update it to consume `staticPageAddress` and `experiencePageAddress`, and assert that the four address facts agree across every **Surface**.

The suite should assert:

- For every Static page, the address facts from `staticPageAddress(path)` match the facts on `staticPage(path, localizer)`, the **Page head** canonical and Twin links, the sitemap `<loc>`, and the **AI index** links. The loop over all three Static pages covers the home `/index.md` exception.
- For the sample Experience, the address facts from `experiencePageAddress(slug)` match `experiencePageReference(experience, SOURCE_LOCALIZER)`, the **Page head** canonical and Twin links, the sitemap `<loc>`, and the **AI index** links.
- The address facts are identical whether the Static page or Experience is projected with Polish or English; only the localized title and language differ. This proves the address itself is language-invariant.
- The served **Twin** remains covered by the existing Twin route suite, which already asserts the canonical and `Content-Location` for Static pages, a known Experience, an unknown slug, and malformed paths.

No new `page-addresses` test file and no new adapter are added. The existing high seam exercises both constructors and the pairing through their consumers.

### Existing focused coverage

Keep the focused suites and update them only where the interface changes:

- The Experience page identity suite asserts the reference gains `twinUrl`, the listing reads it, and the address facts do not change with the **Localizer**.
- The route-head suite asserts the **Unavailable fallback** takes the **Canonical URL** and still publishes the route's canonical.
- The page-head suite, route-surface suite, Twin route suite, discovery route suite, and Machine document suites remain as regression coverage. They should pass with their published expectations unchanged.
- The Twin documents suite remains as the 503 lifecycle check.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check` (no copy or translation-catalog moves)
- `npm run build`
- `git diff --check`

## Out of Scope

- The other architecture candidates: narrowing **Page identity** beyond sourcing its canonical type, making a **Discovery entry** module, collapsing **Structured-data graph** selection, and deriving `PageData` from `Data`.
- Changing `Data` reads, `PageData`, the data RPC entries, or the negotiated-language rule. ADR-0006 remains unchanged.
- A shared Machine document runner or a path-keyed registry. ADR-0005 remains unchanged.
- Changing published URLs, copy, translation catalogs, statuses, headers, canonical URLs, robots policy, **Structured-data graph** semantics, or fallback bodies.
- Giving **Downloadable documents** a Page address or a **Twin**.
- Adding `hreflang`, a localized canonical URL, or a second canonical URL.
- Adding an Effect service, Layer, or runtime dependency for the Page address.
- Reopening the **Page address** glossary entry or ADR-0007.
- Creating separate implementation issue files in this pass; this spec is the implementation artifact.

## Further Notes

- ADR-0007 records why the address is address-only and localizer-free. The glossary already defines **Page address** and composes **Experience page reference** from it.

- The Page address module is deliberately not an Effect service. Its construction is a read, not an Effect pipeline; the existing Effect services consume it as a value. This follows ADR-0003 and ADR-0004.

- The home `/index.md` convention is authored, not derived. A rule would encode the exception implicitly and make the other Static pages look like the norm.

- The sitemap includes **Downloadable documents** that are not pages. They keep their own path and **Canonical URL** and do not receive a Page address or a **Twin**.

- The cross-surface identity suite is the single seam because it already crosses every surface the feature touches. A separate Page address unit test would add a second seam without exercising behavior the cross-surface suite cannot see.

- Revisit if a page family publishes more than one **Twin**, if a third family cannot express its path convention through one constructor, or if a consumer needs a localized title and address together from a **Source projection**.
