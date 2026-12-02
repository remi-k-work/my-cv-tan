# 02: Serve the Discovery documents through the seam

**What to build:** every Discovery document a crawler can fetch — robots.txt, sitemap.xml and llms.txt, each including its unavailable (503) fallback — is answered through the new seam. The documents' bytes and headers are identical to what the constructors produced; what changes is that the service names its documents (kind, outcome, body, location) instead of assembling responses. The llms.txt rule that an index advertises no sibling and never links itself holds, now by construction inside the seam rather than by the caller filtering.

**Blocked by:** 01 (Add the envelope seam beside the constructors it replaces)

**Status:** resolved

- [x] All Discovery-document responses in the discovery service, ok and unavailable alike, are produced through the seam
- [x] The llms.txt response still carries the self-excluding Link behavior: no Link header at all for the index itself
- [x] The discovery route tests pass unchanged: status, Content-Type, Content-Language, Content-Signal, Content-Location, the null-Link rule, no `Vary`, noindex — and HEAD still answers with GET metadata and no body
- [x] No constructor call remains anywhere in the discovery feature
- [x] Type-check, full test suite and lint are green

## Comments

Applied. Robots, the sitemap (ok and 503) and llms.txt (ok and 503) now name themselves through
`machineDocument`; the service passes body and location only. The sitemap's unavailable XML moved to
`discovery/domain/sitemap.ts` beside the builder that owns the document, per the spec's rule that
fallback bodies stay with their surfaces — the legacy constructor in `http.ts` keeps a private copy
of the literal until ticket 04 deletes it, so the string exists twice for one ticket. The llms.txt
self-exclusion now holds by construction: the seam derives the Link set from the location, so the
index response carries no `Link` at all. Discovery tests: 4 files / 26 tests green, unchanged;
type-check clean. Full suite and lint run with the ticket 03 commit.

Code review folded the per-document `respond`/`unavailable` callbacks into the `catalogueDocument`
descriptor: each catalogue document now declares its `kind`, `contentLocation`, builder and
unavailable body once, and the helper issues both seam calls, so a future discovery document is one
descriptor rather than two pass-through closures. The reviewer also noted that `Effect.succeed`
would state the robots constructor's purity better; declined — it would evaluate once at layer
construction and share a single `Response` across reads, breaking the freshness contract the
existing test pins.