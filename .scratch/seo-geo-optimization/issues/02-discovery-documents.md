# 02 — Consolidate discovery documents

Status: resolved
Type: task
Decision: Q3, Q4, Q6

## Work

1. Replace `Robots`, `Sitemap` and `LlmsTxt` with one `DiscoveryDocuments` service exposing
   `robots`, `sitemap` and `llms` as re-runnable `Effect<Response>` documents.
2. Keep the current behavior: robots is a constant, sitemap and llms read
   `Datasets.experienceList(DEFAULT_LANGUAGE)`, and both recover `RequiredDataError` into
   their existing 503 responses with the same log prefixes.
3. Delete `src/features/discovery/services/{robots,sitemap,llms,handlers}.ts`.
4. Update `src/lib/runtime-server.ts` and the three discovery route files to bind
   `documentRoute` directly to the service.
5. Update the discovery service tests to assert the same documents and envelopes.

## Acceptance

- `robots.txt`, `sitemap.xml` and `llms.txt` bodies and headers are unchanged.
- The 503 fallbacks still run for a failed dataset read.
- `npm test` and `npm run type-check` green.

## Verification

Commit `34a9e66`. 57 files / 394 tests green, `type-check` clean; the three
documents and both failure envelopes are asserted by the consolidated
`DiscoveryDocuments` tests.
