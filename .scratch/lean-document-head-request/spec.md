# Simplify the document-head request path

Status: implemented
Date: 2026-12-16
Scope: Remove type erasure and redundant route-state work from the document-head adapter and match-state projection. Published SEO/GEO output is unchanged.

## Problem

`runDocumentHead` erases every result to `unknown`, forcing casts at both public adapters even though both managed runtimes preserve the Effect's success type. The Experience match guard also checks the requested slug's well-formedness separately although strict equality with an already-checked loaded slug makes that second check redundant. The page codec result uses `Option` tagging only to read one value, which ADR-0004 identifies as unnecessary ceremony.

## Changes

- Preserve the generic success type through the isomorphic server/client document-head runner. Centralize TanStack's generic-erasure cast at that framework boundary and keep the separate deliberate `PageHead` to TanStack-head cast at the JSON-LD seam.
- Read the page codec result with `Option.getOrUndefined`, matching the existing root-loader read. Retain the parameter result's `Option` tag because successfully decoded `undefined` params must remain distinct from malformed params.
- Compare Experience slugs before their single necessary well-formedness check.
- Retain content-keyed page-head caching, shared localized builders, canonical identity, indexing rules, and every behavioral test.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, `npm run build`, and `git diff --check` before committing.
