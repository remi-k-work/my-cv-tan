# Share required Source content across Machine documents

Status: implemented
Date: 2026-12-12
Scope: Cache the required English Experience and Education reads once for both Machine document families. Preserve every document body, response, ETag, route, retry policy, and family service.

## Problem

`TwinDocuments` and `DiscoveryDocuments` independently derive and cache the same English Experience read. A runtime serving the home Twin, an Experience Twin, the sitemap, and the AI index therefore performs duplicate source work. Both services also repeat the Source-language and required-data policy instead of sharing its lifecycle.

## Solution

- Add a focused `SourceData` Effect service that exposes required, cached English Experience and Education effects.
- Keep localized `Data` reads unchanged. `SourceData` is the Machine-document consumer that applies `SOURCE_LANGUAGE` and `requireData`.
- Make `TwinDocuments` and `DiscoveryDocuments` consume `SourceData`; retain ownership of their builders, response lifecycles, and document-specific caches.
- Compose one `SourceData` instance into both family layers. Do not add a document registry or merge the family services.
- Preserve failure semantics: successful reads live for the runtime and failed reads are retried by the next document request.

## Verification

Prove that both families share one English read per dataset, retain cached strong ETags, and still recover unavailable data as independent 503 responses. Run focused tests, lint, typechecks, the complete test suite, and `git diff --check`.
