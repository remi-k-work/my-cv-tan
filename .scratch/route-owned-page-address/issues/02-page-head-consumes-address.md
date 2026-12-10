# 02: Page head consumes the route's Page address

**What to build:** One `pageHead` dispatcher with a discriminated input union: static content requires `PageAddress<StaticPagePath>`; Experience content requires `PageAddress<string>`. The static arm uses `staticPageIdentity(address)`; the Experience arm takes its canonical from the route address and its remaining identity facts from `experiencePageProjection`. `PAGE_PATH_BY_TYPE` is deleted. Published output is unchanged.

**Blocked by:** 01

**Status:** implemented

- [x] `pageHead` input is a discriminated union: static content requires `PageAddress<StaticPagePath>`; Experience content requires `PageAddress<string>`.
- [x] `staticPageHead` uses `staticPageIdentity(input.address, input)`; `PAGE_PATH_BY_TYPE` and its path imports are deleted.
- [x] `experiencePageHead` takes canonical from `input.address.canonical` and title, description, language, and screenshot from `experiencePageProjection`; it does not spread the projection's address into the identity.
- [x] `buildPageHead` receives the route address; the canonical link, `og:url`, and Twin link read from it.
- [x] The private assembler input is renamed to `PageHeadAssembly`, leaving `PageHeadInput` for the exported union; `buildPageHead` and `socialCardMeta` follow the rename.
- [x] `page-head.test.ts`, `cross-surface-identity.test.ts`, `twin-routes.test.ts`, and the malicious-content head in the route surface suite pass the address each already computes; their published assertions are unchanged.
- [x] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
