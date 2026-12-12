# Streamline document-head metadata and JSON-LD assembly

Status: implemented
Date: 2026-12-12
Scope: Reduce per-page head bytes and request-local JSON-LD allocation without changing page identity, canonical, indexing, or structured-data output.

## Problem Statement

Every indexable head publishes `twitter:image` and `twitter:image:alt` even though X falls back to the corresponding Open Graph image tags already present. These tags duplicate long URLs and alternative text in every SSR document.

The JSON-LD merger uses an immutable `HashMap`, a separate order array, and `Option` matching for each node. Graphs contain only a handful of nodes and the merger is request-local, so these persistent structures add allocation and obscure a simple first-occurrence-order merge.

## Solution

- Publish only `twitter:card`; retain the Open Graph image URL, alternative text, MIME type, and dimensions that supply X's card fallback.
- Merge JSON-LD nodes into one request-local native `Map`, using the existing string `@id` or anonymous node index as its key. Native map insertion order preserves first occurrence and setting an existing key retains that position.
- Keep the existing undefined-field filtering so a later fragment cannot erase an earlier fact with `undefined`.
- Return the immutable root link inventory directly instead of cloning it for every root head.

## Testing Decisions

Keep the graph merge test that exercises duplicate IDs, undefined values, anonymous nodes, and ordering. Keep all cross-surface identity, safe JSON-LD rendering, canonical, noindex, and localization tests. Remove only assertions that required the intentionally deleted duplicate X image tags.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
