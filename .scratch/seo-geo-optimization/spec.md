# SEO/GEO optimization

Status: implemented (Q1–Q11); all phases landed
Scope: the six SEO/GEO surfaces named in `GLOSSARY.md`, the `src/domain` catalogues they share, and the route/service wiring that exposes them.

This pass follows the completed `.scratch/seo-geo/spec.md`. That spec deliberately put performance and service-boundary cleanup out of scope; this one takes them up without changing what the site publishes.

## 1. Objective

Remove dead weight and redundant abstractions from the SEO/GEO layer, make the localization boundary explicit, and remove repeated work — while keeping every public SEO/GEO value semantically identical.

## 2. Evidence

- `npm test -- --run`: 58 files / 402 tests green; `npm run type-check`: clean; git worktree clean.
- Production SEO/GEO surface: ~48 files / 3.0k lines; tests: ~38 files / 5.1k lines.
- A sourcemapped production build shows the client chunk named `page-head` is a **shared vendor chunk** (254 KB minified / 87 KB gzip). Only 74.7 KB of its source is `src/`, and the head/JSON-LD modules are ~35 KB of that. The bulk is `motion`, `tailwind-merge` and TanStack Router, loaded by the app anyway. There is no SEO-specific bundle problem.
- `Data` decodes every JSON asset once at runtime construction; per-request dataset access is an `Option` lookup. Sitemap and `llms.txt` rebuild a handful of entry objects per request. No measured runtime hotspot.
- `seo-copy-characterization.test.ts` is explicitly a pre-simplification snapshot, not a permanent wire-format guard.
- `documentRoute`'s `keepsVisitorState` is never `true` in production; tests exercise a hypothetical.
- `Robots` is a `Context.Service` around a constant response; `Sitemap` and `LlmsTxt` wrap the same `Datasets` + `recoverDataFailure` pipeline.
- `handlers.ts` in both `discovery` and `markdown` is a one-line re-export layer.
- `AI_DISCOVERY_INDEXES` has exactly one member; its `summary` fields are unpublished.
- Localization currently has three styles in one head: injected `siteNodes(localize)`, global `translateFor` in `breadcrumb`/`experienceCollections`, and `pageHead` resolving again.

## 3. Decisions

| ID | Decision |
| --- | --- |
| Q1 | Optimize runtime and maintainability; preserve the public contract. New metadata is a separate product decision. |
| Q2 | Semantic freeze: same URLs, tags, values and headers. Tag order and internal-only fields may change; no new or removed signals. |
| Q3 | Aggressive deletion inside the SEO/GEO surface where a concept does not earn its keep. |
| Q4 | Effect services own dependencies, failure recovery and I/O; pure projections stay pure functions. No `PageMetadata` service. |
| Q5 | Keep the current feature boundaries (`document-head`, `jsonld`, `markdown`, `discovery`). |
| Q6 | Remove duplicated work only: hoist immutable sitemap/graph pieces, resolve one translator per head, delete dead branches. No caches, bundle surgery or benchmark harness. |
| Q7 | Keep the characterization snapshot through the refactor, delete it at the end. Remove exports that exist only so a test can inspect an internal detail; keep genuine units with their own failure modes. |
| Q8 | Keep Effect idioms (`Match`, `HashMap`, `Option`, `Array`) in pure builders. Only delete code; do not rewrite them as plain TypeScript. |
| Q9 | Resolve one `Translate` at the head/route boundary and thread it down; pure builders never call `translateFor`. |
| Q10 | Record this pass as a new spec + phase issues, update `GLOSSARY.md`, and add ADR-0003. |
| Q11 | Land four or five commits, one per phase, with `type-check` and the full suite green after each. |

## 4. Contract

- One URL per page; language is negotiated, never addressed (ADR-0001).
- Markdown twins, `llms.txt`, `sitemap.xml` and `robots.txt` remain fixed English source documents with `Content-Language: en` and no `Vary` (ADR-0002).
- HTML and JSON-LD remain localized.
- `sitemap.xml`, `llms.txt`, `robots.txt` and the HTML/Markdown envelopes keep their current bytes where the refactor does not intentionally rename an internal symbol.
- The cross-surface test remains the proof that page identity still agrees everywhere.

## 5. Phases

1. **Dead weight** — remove the `LocalizedCopy` service wrapper, `AI_DISCOVERY_INDEXES`, unpublished index summaries, and the dead `keepsVisitorState` generality.
2. **Discovery documents** — one `DiscoveryDocuments` service owning `robots`, `sitemap` and `llms`; delete the per-document services and the `discovery` handler layer.
3. **Head/JSON-LD purity** — thread one `Translate`, simplify the static-page head helper, unexport test-only internals, hoist immutable sitemap entries.
4. **Markdown catalogue** — collapse the double page-twin map and delete the `markdown` handler layer.
5. **Tests and docs** — delete the characterization snapshot, update `GLOSSARY.md`, `src/features/README.md`, ADR-0003 and the phase issue comments.

## 6. Out of scope

New schema types, new artifacts, URL changes, `hreflang`, `/pl/` URLs, sitemap `lastmod`, unknown metadata changes, plain-TypeScript rewrites of Effect idioms, deployment, and performance work that needs a benchmark to justify it.

## 7. Acceptance

- `npm test` and `npm run type-check` green after every phase.
- `npm run lint` and `npm run gt:check` green at the end.
- The characterization snapshot stays green until the final phase.
- The cross-surface and localization-enforcement tests are not weakened.
- No public SEO/GEO value changes except where this spec explicitly records a deletion of an unpublished internal field.

## 8. Issues

| File | Phase | Status |
| --- | --- | --- |
| `issues/01-dead-weight.md` | 1 | resolved |
| `issues/02-discovery-documents.md` | 2 | resolved |
| `issues/03-head-jsonld-purity.md` | 3 | resolved |
| `issues/04-markdown-catalogue.md` | 4 | resolved |
| `issues/05-tests-and-docs.md` | 5 | resolved |
