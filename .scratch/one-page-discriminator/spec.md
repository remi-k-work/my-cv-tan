# One page discriminator in the head

Status: implemented
Date: 2026-12-10
Scope: Tie the static arm of the **Page head** to one discriminator by making its Page address path and its Page
content type provably agree at the type level. Published output is unchanged.

## Problem Statement

`staticPageHead` reads its identity from `address.path` (through `STATIC_PAGES`) while `pageGraph` — called by the same
head — selects its schema.org node from `content.type`. Nothing ties the two together:

- `staticPageAddress(pagePath: StaticPagePath): PageAddress<StaticPagePath>` erases the path literal, so
  `staticPageAddress(EDUCATION_PATH)` is indistinguishable from `staticPageAddress(CONTACT_PATH)`.
- `StaticPageHeadInput` accepts any `StaticPageContent` variant with any `PageAddress<StaticPagePath>`.

So a mismatched pair type-checks today. A probe confirmed it:

```ts
pageHeadFor({ type: "contact" }, SOURCE_LOCALIZER, staticPageAddress(EDUCATION_PATH))                   // compiles
pageHeadFor({ type: "overview", experienceList: [] }, SOURCE_LOCALIZER, staticPageAddress("/contact"))   // compiles
```

Such a head would publish `ContactPage` structure under the education page's title, description and canonical. The
review said "only the routes and tests keep them in step"; that is optimistic — the suites do not pin the pairing
either:

- `cross-surface-identity.test.ts` finds the page node by URL and a coarse `@type` set, never asserting which type
  belongs to which path.
- `page-graphs.test.ts` pins `content.type → node type` independently of any address.
- `page-head.test.ts` covers `/` only.

The single authored truth already exists: `STATIC_PAGES` maps each path to its **Page type** and its identity copy.
Neither consumer reads it — the route hardcodes the path literal, the loader hardcodes the type literal.

**Correction to the review.** The review proposes to "derive one discriminator from the other." That is the expensive
path: `pageGraph` needs `content.type`, and the static data lists travel in that same `type`-discriminated union, so
deriving the type from the address inside the head needs a cast (against the call-site cast-free rule) or a loader/route
re-architecture that reopens the settled `route-owned-page-address` decision ("left the loader to decide the type"). The
cast-free, non-reopening form of "cannot describe different pages" is to make the two keys **provably equal**: narrow the
address to its literal path, and constrain the static head input so the only accepted content type is the one
`STATIC_PAGES` pairs with that path.

## Solution

- `staticPageAddress` becomes generic over the path, preserving the literal:
  `<Path extends StaticPagePath>(pagePath: Path): PageAddress<Path>`.
- Export `StaticPageTypeOfPath<Path extends StaticPagePath> = (typeof STATIC_PAGES)[Path]["type"]` from
  `domain/pages.ts`, beside `STATIC_PAGES`.
- `StaticPageHeadInput` becomes a mapped union pairing each `PageAddress<Path>` with the content variant whose type is
  `StaticPageTypeOfPath<Path>`.
- `pageHeadFor`'s static overload becomes generic over `Path`, so its `page` and `address` parameters share one literal.

A mismatched pair is now a compile error. Runtime and all published output are unchanged.

## Implementation Decisions

- `src/domain/pages.ts`:

  ```ts
  export type StaticPageTypeOfPath<Path extends StaticPagePath> = (typeof STATIC_PAGES)[Path]["type"];

  export const staticPageAddress = <Path extends StaticPagePath>(pagePath: Path): PageAddress<Path> =>
    pageAddress(pagePath, STATIC_PAGES[pagePath].twinPath);
  ```

- `src/features/document-head/domain/page-head.ts`:

  ```ts
  type StaticPageContentFor<Path extends StaticPagePath> = Extract<PageContent, { readonly type: StaticPageTypeOfPath<Path> }>;

  type StaticPageHeadInput = {
    readonly [Path in StaticPagePath]: Localized<StaticPageContentFor<Path>> & { readonly address: PageAddress<Path> };
  }[StaticPagePath];
  ```

  and the overload:

  ```ts
  export function pageHeadFor<Path extends StaticPagePath>(page: StaticPageContentFor<Path>, localizer: Localizer, address: PageAddress<Path>): PageHead;
  ```

  Drop the now-unused `StaticPageContent` alias and the `StaticPageType` import.

- The experience overload and arm are unchanged. The experience address and the loaded experience are both built from
  `params.slug` by the one route, so the experience arm is already single-key. Branding addresses to close the
  cross-family mismatch (experience content with a static address) is out of scope.

- `staticPageIdentity`, `staticPage`, `buildPageHead`, `PageHeadAssembly`, and `pageGraph` are unchanged.

- No ADR and no glossary term: the guard uses the existing **Page type** and **Page address** vocabulary and adds no
  domain concept.

## Testing Decisions

- Required: `cross-surface-identity.test.ts` currently types its three `page(...)` closures against the whole
  `PageAddress<StaticPagePath>` union, which the guard rejects. Rebind each closure to its own path literal
  (`staticPageAddress("/")`, etc.) and drop the `address` parameter.
- No new test file and no new case: the existing behavior suites (`cross-surface-identity`, `page-head`, `page-graphs`,
  `-surfaces`, `twin-routes`) already pin every published value, and there is no `@ts-expect-error` convention in the
  repo to pin the negative at compile time.
- Verified with `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`,
  `npm run gt:check`, and `git diff --check`.

## Out of Scope

- Deriving the graph node type from the address, or the loader's type from the path — casts or a loader/route
  re-architecture, and it reopens `route-owned-page-address`.
- Branding Page addresses to make static and experience addresses non-interchangeable.
- Changing `PageContent`, `pageGraph`, `staticPageIdentity`, `staticPage`, `buildPageHead`, `PageHeadAssembly`, loaders,
  Twins, sitemap, **AI index**, or any published output.
- A new test file, a new test case, an ADR, or a glossary term.

## Further Notes

- Candidate 5 of the 2026-12-10 architecture review, "One page discriminator in the head." The review marks it
  speculative and warns it brushes the settled `route-owned-page-address` decision; this implementation honours that
  decision — the route still owns the address and the loader still owns the type — while making their agreement a type
  error rather than a convention.
- The guard is type-only: removing it restores the silent hole but breaks no test (the review's "weak deletion test").
  It is cheap and cast-free, which is why it is preferred to the review's literal derivation.
- Revisit if a Page type needs an address that is not a `StaticPagePath`, or if a Page address must be constructed from
  something other than a literal path.
