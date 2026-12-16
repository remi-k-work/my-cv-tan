# Project Discovery listings only when a list document needs them

Status: implemented
Date: 2026-12-16
Scope: Remove unused Experience summary work from sitemap and detail-Twin reads while sharing list projections across the AI index and home Twin.

## Problem

The Discovery catalog eagerly builds every Experience listing, including its first-sentence summary. Sitemap generation reads only addresses and image facts, and detail Twins read only the accepted Experience and Page reference, so both pay for summaries they never publish. Rebuilding summaries independently in each list consumer would instead duplicate work between the AI index and home Twin.

## Changes

- Keep crawl-policy filtering, first-slug ownership, Page reference projection, publication order, and slug lookup eager in the Discovery catalog.
- Replace the eagerly stored Employment and Portfolio listing arrays with one memoized `experienceListings()` projection.
- Reuse each catalog entry's accepted Page reference when producing its listing; do not repeat title or address projection.
- Build sitemap and detail Twins from the lightweight entries, while the AI index and home Twin share the memoized listing groups.
- Pin the demand-driven behavior with a test proving sitemap generation performs no summary reads and both list documents share one summary projection.
- Preserve every published URL, summary, Markdown body, sitemap entry, HTTP response, and fallback.

## Verification

Run focused catalog and service tests, `npm run lint`, `npm run type-check`, `npm test`, `npm run build`, and `git diff --check` before committing.
