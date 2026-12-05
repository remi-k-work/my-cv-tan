# 03 — Remove verified redundancy

Type: task
Status: complete
Phase: 3

## Task

Review the remaining SEO/GEO source modules and tests for unused exports, duplicate lifecycle code, and assertions with another canonical owner. Follow ADR-0003/0004 and ADR-0005.

## Acceptance

- Remove only code proven unused or test coverage proven redundant/structural.
- Keep pure projections out of Effect Services and keep effectful boundaries in their existing family services unless a concrete lifecycle case justifies a change.
- Record why any candidate was retained when earlier audit history rules it out.

## Result

- Removed the duplicate static-page `heading` field and its two now-unused messages as part of issue 02.
- Retained the existing feature Services: they own data access, response construction, and recovery; domain projections remain pure. No additional seam or Effect Service would reduce what callers need to know.
- Kept all test files. Merged the duplicated English Twin H1 assertion into the cross-surface identity contract; the localization test retains its distinct Polish-leakage check. Route failure handling, sitemap crawlability/XML escaping, and machine-response headers each cover distinct behavior.

