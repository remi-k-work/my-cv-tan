# 02: Collapse Page head builders behind one Page type dispatch

**What to build:** One `pageHead(input: Localized<PageHeadPage>)` that dispatches on **Page type** and owns identity construction, social-card image choice, Open Graph type, and **Structured-data graph** selection. Routes and all direct head call sites migrate to the dispatcher. Published output stays unchanged.

**Blocked by:** 01

**Status:** implemented

- [x] `PageHeadPage` covers `overview`, `education`, `contact`, and `experience`; `pageHead` is the only exported head builder.
- [x] `pageHead` owns Static page identity through `staticPage`, Experience identity through `experiencePageIdentity`, the global versus Experience social image, `"website"` versus `"article"`, and the `pageGraph` call.
- [x] The four old head builders are removed with no aliases; the private head assembler is renamed so the public `pageHead` is unambiguous.
- [x] `{-$slug}.tsx`, `education.tsx`, and `contact.tsx` pass Page type plus loaded content; the `runRouteHead` canonical and fallback behavior stay unchanged.
- [x] `page-heads.test.ts`, the cross-surface identity suite, the route-surface suite, and the Twin-route suite call `pageHead`; their published assertions stay unchanged.
- [x] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
