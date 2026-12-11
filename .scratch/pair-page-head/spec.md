# Pair Page content and Page address at the head seam

Status: implemented
Date: 2026-12-11
Scope: Tie the successful Page head's Page content and Page address into one paired value so a mismatched pair is a compile error; make the Unavailable fallback read the same Page address; keep published output unchanged.

## Problem Statement

The index route passes the Page state it loaded as a union and separately passes the Page address it built. The Page head is generic over Page content, so when the route passes the union, the compiler widens the Page content parameter to the whole union and the address parameter to a union of addresses. The Page head cannot narrow the address from the content discriminant and asserts the static arm's address with a cast. The cast type-checks even when the content and address belong to different page families, so the compile-time agreement the one-page-discriminator work introduced is not enforced at the one route that passes a union.

Published output is correct today only because the route and its loader happen to keep the pair in step. The index route's fallback and success heads also derive their canonical through the same expression today, but the type does not require that agreement; a future edit can pass one address for the success head and another for the fallback.

## Solution

The route pairs the Page content it loaded with the Page address it already built into one value whose arms carry both. The Page head and the Unavailable fallback read that one value: the Page head narrows once, its static branch is cast-free, and a mismatched pair is a compile error. The route remains the binder of the Page address; the loader and Structured-data graph contracts stay content-only; published output is unchanged.

## User Stories

1. As a visitor, I want the page I requested to keep its own Canonical URL even when content cannot be loaded, so that an outage never changes the page's identity.

2. As a visitor, I want the page's title, description, and structured-data type to describe the page I requested, so that search results and AI answers do not mix two pages.

3. As a search engine, I want the success Page head and the Unavailable fallback to cite one Canonical URL, so that one response cannot advertise two addresses.

4. As an AI fetcher, I want the canonical and Twin links to come from the route's Page address, so that citations stay stable when the Page head changes.

5. As a maintainer, I want Page content and its Page address to arrive at the Page head as one value, so that a mismatched pair is a compile error rather than a convention.

6. As a maintainer, I want the static branch of the Page head to read an address that the compiler has narrowed to a Static page path, so that the title, description, canonical, and structured-data type are provably from the same page.

7. As a maintainer, I want the Page head to have no cast, so that a future change cannot silently widen the address back to an arbitrary path.

8. As a route author, I want to build the paired value from the route state I already have, so that the Page head does not reconstruct an address the route already owns.

9. As a route author, I want the index route to pair only when the requested slug and the loaded Page type agree, so that a loader anomaly fails closed instead of publishing mismatched content.

10. As a route author, I want the Experience address to come from the requested slug, so that the canonical names the visitor's URL, not a loaded-data anomaly.

11. As a maintainer, I want the Unavailable fallback to read the paired value's address when a page exists, so that the success and fallback heads cannot diverge even if a route passes only one address.

12. As a maintainer, I want the unavailable arm to require an address only when no page exists, so that the type reflects the one case where the route must supply it.

13. As a maintainer, I want the loader and Structured-data graph contracts to stay content-only, so that this change does not move addresses into data loading or graph construction.

14. As a test author, I want the existing cross-surface and route-surface suites to build paired values, so that tests exercise the same contract as production routes.

15. As a test author, I want a compile-time fixture that fails if a mismatched pair type-checks, so that removing the guard breaks `npm run type-check` instead of passing silently.

16. As a reviewer, I want all published metadata, links, JSON-LD, URLs, statuses, headers, and fallback bodies to remain unchanged, so that this refactor hides no SEO/GEO behavior change.

17. As a reviewer, I want the route head spec to make a known page and an unavailable page distinct cases, so that a success spec cannot omit the address the fallback would need.

18. As a future contributor, I want no new runtime service, Layer, path registry, or address table, so that this remains an in-process type and interface change.

19. As a future contributor, I want the one-page-discriminator intent to hold for union callers, so that the index route cannot reintroduce the cast.

20. As a maintainer, I want no ADR or glossary change, so that the settled Page head and Page address vocabulary stays stable.

## Implementation Decisions

- Define `PageHeadInput` in the Page content module beside `PageContent` and `PageAddressFor`: a distributed union that pairs each Page content arm with the Page address its Page type owns. Experience content accepts any Page address. The type is the proof; there is no pair constructor because a generic constructor still accepts a union caller, and a correlated tuple constructor cannot be implemented cast-free.

  ```ts
  type Placed<Content extends PageContent> = Content extends unknown
    ? Content & { readonly address: PageAddressFor<Content> }
    : never;

  type PageHeadInput = Placed<PageContent>;
  ```

  This type shape came from a throwaway type probe: it narrows content and address together on the discriminant, which the generic and tuple forms do not.

- `pageHead` takes one `PageHeadInput` and a Localizer. `input.type` narrows both the content and the address; the static branch calls `staticPageIdentity(input.address, localizer)` with no cast. The Experience branch is unchanged.

- Keep `pageGraph` content-only: the Page head passes the narrowed value, which is structurally a Page content; the graph never reads the address.

- `RouteHeadSpec` becomes a union of two arms: a known Page arm carrying the paired value and the match chain, and an unavailable arm carrying the match chain and a Page address. The known Page arm has no separate address.

  ```ts
  type RouteHeadSpec =
    | { readonly page: PageHeadInput; readonly matches: MatchChain }
    | { readonly page: null | undefined; readonly matches: MatchChain; readonly address: PageAddress };
  ```

- `routeHead` returns the Not-found fallback first. For a nullish page it uses the unavailable arm's Page address. For a known page it uses the pair's Page address for both the Unavailable fallback and the success Page head, then delegates to `pageHead`. The success and fallback canonicals can no longer diverge.

- `runRouteHead` and the Document head effect boundary lose their Page content generic; they forward the spec unchanged.

- The two Static page routes pair their loader state with `staticPageAddress(path)` when the loader state is present; when it is nullish they pass the unavailable arm with the same address.

- The index route first decides the address family from `params.slug`. Within the home family it pairs only when the loaded Page type is `overview`; within the Experience family it pairs only when the loaded Page type is `experience`, using `experiencePageAddress(params.slug)`. Any disagreement sends the unavailable arm with the requested address. The success address never comes from the loaded Experience's slug.

- Update direct Page head callers in the cross-surface, Twin route, and route surface suites to build one paired value per page. Update the route head suite's known-page fallback case to pair the content and assert the fallback reads the pair's address.

- No ADR and no glossary term: this is a reversible, behavior-preserving interface change within the existing Page head and Page address vocabulary. Cite the one-page-discriminator and route-owned-page-address specs.

## Testing Decisions

- Good tests assert published behavior through the highest seam callers cross. For this change the runtime seams are the route `head()` contract, the route head fallback, and the Page head dispatcher; the compile-time contract at the same Page head and route head interfaces is the exception.

- No new runtime seam and no new runtime test file. The route surface suite already calls each HTML route's `head()` with loader data, match chain, and params; it is the highest seam for the index route's pairing branch. The cross-surface suite and the Twin route suite already exercise the Page head dispatcher directly. The route head suite already exercises the fallback.

- Update the route head suite's failing-chain table: keep the nullish-page cases on the unavailable arm; give the known-page case a paired value and assert the Unavailable fallback still uses that pair's address.

- Add one compile-time fixture, `page-head.types.ts`, beside the Page head domain tests. It is not a Vitest test: the test runner includes only `src/**/*.test.ts`, while the type fixture is included by `tsc`. It pins two negatives with `@ts-expect-error`: `pageHead` rejects overview content beside an Experience Page address, and `runRouteHead` rejects a success spec whose Page content and Page address do not agree. The fixture fails `npm run type-check` if either error disappears or moves.

- Prior art: the cross-surface identity suite and the route surface suite for published Page head behavior; the route head suite for fallback behavior. The type fixture has no prior art in this repo; the one-page-discriminator spec recorded the missing convention, and this spec introduces it for the one guard that is type-only.

- Verification: `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`, `npm run gt:check`, and `git diff --check`.

## Out of Scope

- The reverse cross-family hole: Experience content beside a Static page address is still accepted because every Static Page address is assignable to `PageAddress<string>`. Closing it needs branded or nominal Page addresses and reopens ADR-0007's shared address type.

- Moving Page address construction into loaders, or deriving the Page type from the address. Both reopen the route-owned Page address decision.

- Changing `PageContent`, `pageGraph`, `staticPageIdentity`, `staticPage`, or the meaning of `PageAddressFor`.

- Changing published metadata, links, JSON-LD, URLs, statuses, headers, fallback bodies, robots policy, Twins, sitemap, AI index, or Discovery documents.

- A new runtime service, Layer, path registry, or address table.

- Reopening ADR-0005 or ADR-0007.

- An ADR or a glossary term.

## Further Notes

- Candidate 1 of the 2026-12-11 architecture review. The cast was introduced by commit `62b72f0` after the one-page-discriminator implementation; that spec kept union callers and address branding out of scope, so the index route's union reopened the hole.

- The one-page-discriminator spec called its own guard type-only and noted that removing it breaks no test. This spec adds the compile-time fixture that makes the guard load-bearing.

- The pair has no constructor by design. A generic constructor accepts a union caller and cannot prove agreement; a correlated tuple constructor can reject the caller but cannot be implemented cast-free. The distributed object union is the proof, and callers build one arm with a spread.

- The route's mismatch branch is fail-closed and should not occur while the index loader dies on an unknown slug; it exists so the type checker can prove the pairing rather than trusting the loader.

- The Experience Page address remains `PageAddress<string>`; the cross-family ambiguity is unchanged and deliberately out of scope.
