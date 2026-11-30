# 05 — Tests and docs

Status: open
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
