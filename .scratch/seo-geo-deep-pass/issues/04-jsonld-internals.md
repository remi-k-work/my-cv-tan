# 04 — JSON-LD internals

Type: task
Status: resolved
Phase: 4

## Task

Remove the remaining hand-built page-graph paths and collapse the single-consumer
school subgraph, without merging the three JSON-LD vocabulary modules.

## Steps

1. `page-graphs.ts`:
   - `pageGraph` gains `breadcrumb?: boolean` (default `true`); it includes the
     breadcrumb node only when true;
   - `homeJsonLd` calls `pageGraph` with `breadcrumb: false` instead of hand-building
     `webPageNode`;
   - fold `schoolSubgraph` into `educationJsonLd`, keeping the empty-list case and the
     `personEdge({ alumniOf })` edge;
   - `experienceCollections` takes one object argument
     `{ employment, projects, localizer }`;
   - keep `employerNodes` inline and `STATIC_PRIMARY_IMAGE` as is.
2. `models.ts`: move `PageNodeType` there from `nodes.ts`.
3. Table-drive `page-graphs.test.ts`:
   - group the per-page cases (education, contact, home, experience) into one table of
     expected page-node type, mainEntity, breadcrumb, primary image, `hasPart`, and
     related links;
   - keep the empty-list, invalid-repository, no-repository, dedupe, role
     normalization, page-node-order, `@id`-fragment, merge, and unabridged-description
     cases.
4. Table-drive `nodes.test.ts`:
   - group the optional-field cases for `webPageNode`, `collectionNode`, and
     `experienceNode`;
   - keep the omission, employment/project, no-repository, `personEdge` identity,
     `jsonLdGraph` merge/escape, cloned-site-node, and bilingual breadcrumb cases.
5. Run the gates and diff the JSON-LD baseline.

## Acceptance

- Every published graph is byte-identical to the phase-1 baseline.
- `machine-readable-identity.test.ts`, `document-head.test.ts`, and
  `page-head.test.ts` green.
- Every assertion removed from the two test files has a surviving owner or is made
  structurally impossible by the new `pageGraph` flag.
- `npm test`, `npm run type-check`, `npm run lint`, `npm run gt:check` green.

## Comments

- `pageGraph` gained `breadcrumb?: boolean` (default `true`); `homeJsonLd` now builds
  through it with `breadcrumb: false`, so its hand-built `webPageNode` is gone. The home
  node keeps its `hasPart` and call sites unchanged because `PageGraphSpec` carries it.
- `schoolSubgraph` is now a private helper of `educationJsonLd`, keeping the empty-list
  case and the `personEdge({ alumniOf })` edge. Its three test cases now read through
  `educationJsonLd`, which is the only caller.
- `PageNodeType` moved to `jsonld/domain/models.ts`; `nodes.ts` no longer exports a type
  solely for its sibling.
- `experienceCollections` takes one object `{ employment, projects, localizer }`.
- 38 core files / 278 tests (plus the local baseline diff); all four gates green, and the
  JSON-LD graphs are byte-identical to the phase-1 baseline.
