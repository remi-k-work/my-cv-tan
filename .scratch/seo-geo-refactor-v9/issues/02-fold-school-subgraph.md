# 02 — Fold `schoolSubgraph`

Type: task
Status: resolved
Phase: 2

## Task

Remove the single-use `schoolSubgraph` helper in
`src/features/jsonld/domain/page-graphs.ts` by inlining it into `educationGraph`.

## Changes

- Replace the `schoolSubgraph(identity.canonical, educationList)` call with its
  `Array.match` body inside `educationGraph`.
- Preserve the exact node order: page graph nodes, school nodes, then the
  `personEdge` alumni edge.
- Preserve every field and identifier: `@type`, `@id` (`#school-N`), `name`,
  `description: inlineText(info)`, `address`, `alumni: { "@id": PERSON_ID }`, and the
  `alumniOf` references.
- Delete the `schoolSubgraph` function.
- Remove any import that becomes unused; keep `Array`, `inlineText`, `PERSON_ID`,
  and `personEdge` because the inlined body still uses them.

## Acceptance

- `schoolSubgraph` no longer exists.
- `page-graphs.test.ts` passes without modification.
- The semantic baseline passes for both education heads.
- `npm test`, `npm run type-check`, `npm run lint`, and `npm run gt:check` green.
- One commit.

## Comments

Folded in `446215b`. `page-graphs.test.ts` and the semantic baseline passed without
modification; the school node order and identifiers are unchanged.
