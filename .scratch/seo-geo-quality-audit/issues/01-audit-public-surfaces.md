# 01 — Audit public SEO/GEO surfaces

Type: task
Status: complete
Phase: 1

## Task

Compare the current HTML head, JSON-LD, machine documents, route handlers, response headers, and their contract tests with the accepted decisions and current Search Central guidance.

## Findings

- HTML uses one canonical URL across negotiated English and Polish content. Keep this by decision; do not add localized URL variants or `hreflang`.
- Machine documents are structurally English source projections. Keep them, but describe them as optional retrieval surfaces rather than Google ranking signals.
- `robots.txt` and HTTP `Content-Signal` both express the existing search/AI-input/AI-training permission. Preserve that policy.
- The sitemap's URL and image entries share the same identity builders as HTML and Twins. Its XML escapes values and omits unsupported `lastmod` facts.
- The JSON-LD graph connects `WebSite`, `Person`, publisher, page, and page-specific entities. Employment records have no reliable structured date source.
- Static pages represented their H1 in separate `copy.heading` values, even though each already had a localized `copy.title` used by the head and graph. Issue 02 removes this duplicate and aligns the H1s.
- The surviving tests cover distinct identity, localization, response, crawler-policy, encoding, and recovery contracts. No further test deletion was justified.

## Acceptance

- All four features and route/response wiring have an owner in the audit.
- Public facts and policy decisions are recorded in the parent spec.
- The audit findings and accepted changes are recorded in the parent spec; implementation work is tracked in issues 02 and 04.

