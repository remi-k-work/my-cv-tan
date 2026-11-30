# 03 — Head and JSON-LD purity

Status: resolved
Type: task
Decision: Q6, Q7, Q8, Q9

## Work

1. Resolve one `Translate` at the page-head/route-head boundary and pass it through
   `pageHead`, `staticPageHead`, `experienceHead`, `globalSocialImage`, `experienceSeo`,
   `experienceImageAlt`, `notFoundHead`, `unavailableHead`, `breadcrumb`, `pageGraph` and
   `experienceCollections`. Pure builders must not call `translateFor`.
2. Keep `Option`, `Match`, `HashMap` and `Array` as they are (Q8).
3. Simplify `staticPageHead`: resolve the page copy once, then pass the resolved copy and
   graph to the shared layout instead of threading a graph callback through a generic input.
4. Unexport internals that exist only for tests: `pageHead`, `ROOT_HEAD`,
   `OPEN_GRAPH_LOCALES`, `ROBOTS_DISALLOW_PATHS`, `AI_NOTES`, `SITE_OPENING`,
   `HOME_COUNTRY_NAME`, `encodeParens` and `AI_INDEX_MARKDOWN_LINKS`. Keep genuine units
   (`requireData`, `experienceCollections`, `schoolSubgraph`).
5. Hoist the immutable static-page and download entries in
   `src/features/discovery/domain/sitemap.ts`; leave the per-request experience entries
   dynamic.

## Acceptance

- Every head and JSON-LD document is semantically unchanged; the characterization snapshot
  stays green.
- No pure builder calls `translateFor`.
- `npm test` and `npm run type-check` green.

## Verification

Commit `69ad254`. 57 files / 394 tests green, `type-check` and `lint` clean. One
`Translation` is resolved at the route boundary and threaded through every head
and graph builder; the characterization snapshot stayed green through the change.
