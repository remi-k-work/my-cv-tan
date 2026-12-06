# 01 — Simplify service boundaries

Type: task
Status: resolved

## Task

Remove redundant service method parameters, adapter files, path-keyed registries, and pure helper ceremony while preserving ADR-0003 through ADR-0005.

## Result

`Data` now exposes request-lazy Effects consumed directly by loaders and RPC handlers. Static Twins have named effects. Isomorphic head execution has one adapter. Discovery response policy uses the semantic AI-index kind. Pure sitemap, route-head, JSON-LD, Markdown, and DocumentHead projections were simplified without introducing Effect runtime dependencies. No new service or registry was added.
