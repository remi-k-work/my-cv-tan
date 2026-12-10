# 01: Move the Experience address beside its path codec

**What to build:** Add `src/domain/experience-address.ts` exporting `experiencePageAddress`, derived through the
Experience path codec and the shared `pageAddress` pairing. Delete the function and its unused imports from
`page-projection.ts`, importing the address from the new home, and repoint the five importers (slug route, sitemap,
twin-documents, and two test suites) with no re-export shim. Leave the codec in `urls.ts`, the localized builders in
`page-projection.ts`, and published output unchanged. No new test file, glossary term, or ADR.

**Status:** implemented

- [x] `src/domain/experience-address.ts` exports `experiencePageAddress` importing `pageAddress` and the codec.
- [x] `page-projection.ts` defines no address, drops the unused imports, imports the address, and keeps its four copy
      builders unchanged.
- [x] The slug route, `sitemap.ts`, `twin-documents.ts`, `-surfaces.test.ts`, and `cross-surface-identity.test.ts`
      import `experiencePageAddress` from `@/domain/experience-address`; the two test suites split the combined import.
- [x] The Experience path codec stays in `src/domain/urls.ts`; no behavior, output, or type changes.
- [x] `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`,
      `npm run gt:check`, and `git diff --check` pass.
- [x] No new test file, glossary term, ADR, or re-export is added.
