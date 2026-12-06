# 04 — Verify production contracts

Type: task
Status: resolved

## Task

Run formatting, linting, type-checking, all tests, translation validation and catalog checks, and a production build. Inspect avatar and Leaflet build references, verify the deleted public assets stay deleted, and confirm server-only Effect services remain absent from the client bundle. Do not deploy.

## Result

Formatting, linting, type-checking, all 38 test files / 174 tests, translation validation (99 entries), catalog generation check, and both client/server production builds passed. Production artifact assertions confirmed one stable public avatar with no duplicate hashed avatar, all three Leaflet marker assets bundled from package sources, all five removed public PNGs absent, and no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references in client JavaScript. No deployment was performed.
