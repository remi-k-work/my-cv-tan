# 03: Bind the Page address at each route and pin fallback agreement

**What to build:** Education, Contact, and the index route bind one **Page address** each. Static routes call `staticPageAddress(PATH)` beside the path they already name. The index route uses the requested slug for an Experience and a narrow `homeAddress` alias for `/`, so the success head and the **Unavailable fallback** consume the same object. The route surface suite gains one success-versus-fallback canonical equality case per HTML route. Published output is unchanged.

**Blocked by:** 02

**Status:** implemented

- [x] `education.tsx` and `contact.tsx` build `staticPageAddress(PATH)` once in `head()` and pass it to `runRouteHead` and `pageHead`.
- [x] `{-$slug}.tsx` builds `homeAddress` and the requested-slug address once; the Experience branch uses the received address, the list branch uses `homeAddress`, and the separate canonical expression is gone.
- [x] `-surfaces.test.ts` adds one success-versus-fallback canonical equality case per HTML route, including an index route case with an Experience slug.
- [x] `npm test -- --run`, `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm run build`, and `git diff --check` pass.
- [x] The diff contains no changes to `Data`, `PageData`, loaders, RPC entries, Twins, Discovery documents, the root head, robots policy, or JSON-LD values.
