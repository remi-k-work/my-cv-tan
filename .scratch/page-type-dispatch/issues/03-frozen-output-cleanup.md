# 03: Prove frozen output and remove residual dispatch

**What to build:** Remove residual old builder exports and imports, prove the cross-surface agreement still holds for all four Page types, and run the full verification plan. No new ADR.

**Blocked by:** 02

**Status:** pending

- [ ] No residual `homeHead`, `educationHead`, `contactHead`, `experienceHead`, `homeGraph`, `educationGraph`, `contactGraph`, or `experienceGraph` exports or imports remain.
- [ ] The cross-surface identity suite still proves **Page head**, **Structured-data graph**, **Twin**, sitemap, and **AI index** agree for every **Static page** and the sample **Experience**.
- [ ] The graph suite proves Page type mapping: `overview` to `ProfilePage`, `education` to `CollectionPage`, `contact` to `ContactPage`, and `experience` to `WebPage`.
- [ ] Published metadata, JSON-LD values, URLs, copy, statuses, headers, Twins, sitemap, **AI index**, and fallbacks are unchanged.
- [ ] Full verification plan passes: `npm test -- --run`, `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm run build`, and `git diff --check`.
- [ ] No new ADR is added; ADR-0003, ADR-0004, ADR-0005, ADR-0006, and ADR-0007 remain unchanged.
