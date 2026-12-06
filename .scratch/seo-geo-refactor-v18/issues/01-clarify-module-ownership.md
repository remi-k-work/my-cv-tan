# 01 — Clarify module ownership

Type: task
Status: resolved

## Task

Extract RFC 8288 header serialization from `src/domain/links.ts` into a focused module. Move the shared Crawl policy out of `src/features/discovery/domain/robots.ts` into `crawl-policy.ts`. Update imports and focused tests without changing link bytes, robots.txt, sitemap policy, or public exports that still have a clear owner.

## Result

`link-header.ts` now owns `LinkTag` plus RFC 8288 parameter escaping and serialization, while `links.ts` retains published link declarations and has a one-way dependency on the serializer module. `crawl-policy.ts` owns the descriptively named `DISALLOWED_PATH_PREFIXES` and crawlability predicate consumed by both robots.txt and sitemap generation. Tests follow the same ownership split: serializer cases, AI-index link projection, Crawl policy boundaries, and sitemap policy integration each have a focused home. No compatibility re-export or path registry was added.

Focused extraction suites passed (4 files / 12 tests), as did type-checking and `git diff --check`; final full verification is tracked separately.
