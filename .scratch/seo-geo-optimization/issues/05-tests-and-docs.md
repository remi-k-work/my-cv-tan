# 05 — Tests and docs

Status: resolved
Type: task
Decision: Q7, Q10, Q11

## Work

1. Delete `src/features/__tests__/seo-copy-characterization.test.ts` after the refactor is
   green. Move any assertion that is still the only proof of a public invariant into the
   owning feature test.
2. Update `GLOSSARY.md`: remove the one-element `AI_DISCOVERY_INDEXES` catalogue, add
   “Page head” and “Source projection”, and keep the existing surface vocabulary.
3. Add `docs/adr/0003-services-own-effects.md`: Effect services own dependencies, failure
   recovery and I/O; pure projections stay pure functions; the translator is an explicit
   parameter.
4. Update `src/features/README.md` for the consolidated discovery service and the removed
   handler layers.
5. Mark every phase issue resolved with a short verification comment.

## Acceptance

- `npm test`, `npm run type-check`, `npm run lint` and `npm run gt:check` green.
- The cross-surface test and localization-enforcement test still pass.
- The glossary and ADR use the names the code uses.

## Verification

`seo-copy-characterization.test.ts` is deleted; every invariant it held is still
asserted by `page-head`, `fallback`, `document-head`, `detail-twin`, `llms`,
`sitemap`, `machine-readable-identity` and `localization-enforcement`.
`GLOSSARY.md` gains "Page head" and "Source projection" and drops
`AI_DISCOVERY_INDEXES`; `docs/adr/0003-services-own-effects.md` records the
service/purity boundary; `src/features/README.md` names the consolidated services.
Final gate: `npm test -- --run`, `npm run type-check`, `npm run lint` and
`npm run gt:check` all green.
