# 03: Serve the Twins through the seam

**What to build:** every Twin a fetcher can retrieve — the three static Twins and the experience Twin, each including its not-found (404) and unavailable (503) fallback documents — is answered through the new seam. The served bytes and headers are identical to what the Twin constructors produced; what changes is that the service names its documents (kind, outcome, body, the canonical the Twin names, its twin location) instead of assembling responses. The canonical-plus-AI-index Link composition and the optional Content-Location now come from the seam.

**Blocked by:** 01 (Add the envelope seam beside the constructors it replaces)

**Status:** resolved

- [x] All Twin responses in the markdown service — ok, not-found and unavailable — are produced through the seam, including the nested-path and malformed-URL 404s that publish no Content-Location
- [x] The twin document-routes tests pass unchanged: Content-Type, Content-Language, the canonical Link header, Content-Location, the 404 envelope (no-store, noindex, no Vary), and HEAD parity
- [x] No constructor call remains anywhere in the markdown feature
- [x] Type-check, full test suite and lint are green

## Comments

Applied. The three static Twins and the experience Twin — ok, 404 and 503 alike — now name themselves
through `machineDocument`, passing the canonical the Twin describes and the absolute location it
answers at. A small `twinContentLocation` helper unwraps the optional location once, so the
nested-path and malformed-URL 404s still publish no `Content-Location` and the experience 404 still
names the queried Twin. Twin tests pass unchanged (6 files / 70 tests); full suite and lint green
with this commit.

Code review applied no code change here. The reviewer suggested renaming `twinContentLocation` and
routing the served-Twin path through it as well; declined — the name matches the field it fills, and
the happy path holds a required path, so wrapping it in `Option.some` to reuse the unwrap would add
ceremony the repo's idiom rules argue against. The caller-side `absoluteUrl` was reviewed and judged
consistent with the settled seam signature.