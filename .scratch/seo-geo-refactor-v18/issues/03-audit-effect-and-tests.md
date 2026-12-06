# 03 — Audit Effect boundaries and tests

Type: task
Status: resolved

## Task

Audit SEO/GEO Effect services, pure projections, and nearby helpers for evidenced redundant work or abstraction. Introduce no service without an effectful ownership benefit. Map overlapping tests to their strongest owner and remove only redundant assertions while preserving behavioral coverage.

## Result

`Data`, `DocumentHead`, `TwinDocuments`, and `DiscoveryDocuments` already own their effects at the correct boundaries. The pure URL, head, sitemap, AI-index, and image projections use Effect's data modules where composition benefits from them; wrapping these projections in services or adding caches would add indirection without owning new effects.

The candidate overlapping tests each retain a distinct contract: URL codecs own segment escaping, Page identity owns projection composition, Social card tests own the complete metadata set, sitemap tests own XML escaping and image shape, AI-index tests own citation/listing policy, and the cross-surface suite owns identity across real authored content. Route-state unit tests and route integration tests likewise remain distinct. No test was therefore safe to remove. Merged one duplicated test import and verified the focused audit suites: 4 files / 15 tests passed.
