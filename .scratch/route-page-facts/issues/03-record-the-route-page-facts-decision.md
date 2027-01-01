# 03: Record the route page facts decision

Part of the [route-page-facts spec](../spec.md).

**What to build:** Record the settled route page facts ownership in the project's decision records. Amend ADR-0007 in place with a dated amendment recording that route facts owns choosing the **Page address** and the fallback canonical from route identity while page-family constructors remain the path-convention owners and no path-keyed address table is introduced. Add a dated superseding note to the `page-head-cache-identity` spec where it said route callbacks and the `DocumentHead` page interface stay unchanged, while leaving its no-cache, success-only Localizer cache, content-keyed head cache, and other decisions recorded. Leave `GLOSSARY.md` unchanged and create no new ADR.

**Blocked by:** 02 (Route DocumentHead and route heads through route page facts)

**Status:** implemented

- [x] ADR-0007 is amended in place with a dated amendment recording route facts choosing the **Page address** and fallback canonical while page-family constructors remain the path-convention owners and no address table is introduced.
- [x] The `page-head-cache-identity` spec receives a dated superseding note where it said route callbacks and the `DocumentHead` page interface stay unchanged.
- [x] The `page-head-cache-identity` spec's no-cache, Localizer cache, content-keyed head cache, and other decisions remain as recorded.
- [x] `GLOSSARY.md` is unchanged and no new ADR is created.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implementation on 2027-01-01: added the dated 2027-01-01 amendment to ADR-0007 and a dated superseding note to the `page-head-cache-identity` spec's `DocumentHead` resolution decision; `GLOSSARY.md` unchanged and no new ADR created. Verified `npm run type-check`, `npx vp lint`, and `npm test` (62 files, 299 tests).
