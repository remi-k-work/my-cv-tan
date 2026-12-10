# 01: Pair the static Page type with its address path

**What to build:** Make the static arm of the Page head use one discriminator. Narrow `staticPageAddress` so it
preserves its literal path, export `StaticPageTypeOfPath` from `domain/pages.ts`, and constrain the static head input so
the content Page type must equal `STATIC_PAGES[address.path].type`. A mismatched `{ type, address }` pair becomes a
compile error. `pageHeadFor`'s static overload becomes generic over the path. No runtime or published-output change. No
new test file, ADR, or glossary term.

**Status:** implemented

- [x] `staticPageAddress` is generic over `Path extends StaticPagePath` and returns `PageAddress<Path>`.
- [x] `domain/pages.ts` exports `StaticPageTypeOfPath<Path extends StaticPagePath>`.
- [x] `StaticPageHeadInput` pairs each literal path with its Page content variant; `pageHeadFor`'s static overload is
      generic over `Path`.
- [x] A mismatched `{ type, address }` pair fails type-check; all published output is unchanged.
- [x] `cross-surface-identity.test.ts` page closures bind their own path literal.
- [x] `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`,
      `npm run gt:check`, and `git diff --check` pass.
- [x] No new test file/case, ADR, or glossary term.
