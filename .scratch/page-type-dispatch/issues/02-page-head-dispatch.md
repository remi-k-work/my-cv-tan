# 02: Collapse Page head builders behind one Page type dispatch

**What to build:** One `pageHead(input: Localized<PageHeadPage>)` that dispatches on **Page type** and owns identity construction, social-card image choice, Open Graph type, and **Structured-data graph** selection. Routes and all direct head call sites migrate to the dispatcher. Published output stays unchanged.

**Blocked by:** 01

**Status:** pending

- [ ] `PageHeadPage` covers `overview`, `education`, `contact`, and `experience`; `pageHead` is the only exported head builder.
- [ ] `pageHead` owns Static page identity through `staticPage`, Experience identity through `experiencePageIdentity`, the global versus Experience social image, `"website"` versus `"article"`, and the `pageGraph` call.
- [ ] The four old head builders are removed with no aliases; the private head assembler is renamed so the public `pageHead` is unambiguous.
- [ ] `{-$slug}.tsx`, `education.tsx`, and `contact.tsx` pass Page type plus loaded content; the `runRouteHead` canonical and fallback behavior stay unchanged.
- [ ] `page-heads.test.ts`, the cross-surface identity suite, the route-surface suite, and the Twin-route suite call `pageHead`; their published assertions stay unchanged.
- [ ] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
