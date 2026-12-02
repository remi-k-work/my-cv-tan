# 03: Serve the Twins through the seam

**What to build:** every Twin a fetcher can retrieve — the three static Twins and the experience Twin, each including its not-found (404) and unavailable (503) fallback documents — is answered through the new seam. The served bytes and headers are identical to what the Twin constructors produced; what changes is that the service names its documents (kind, outcome, body, the canonical the Twin names, its twin location) instead of assembling responses. The canonical-plus-AI-index Link composition and the optional Content-Location now come from the seam.

**Blocked by:** 01 (Add the envelope seam beside the constructors it replaces)

**Status:** ready-for-agent

- [ ] All Twin responses in the markdown service — ok, not-found and unavailable — are produced through the seam, including the nested-path and malformed-URL 404s that publish no Content-Location
- [ ] The twin document-routes tests pass unchanged: Content-Type, Content-Language, the canonical Link header, Content-Location, the 404 envelope (no-store, noindex, no Vary), and HEAD parity
- [ ] No constructor call remains anywhere in the markdown feature
- [ ] Type-check, full test suite and lint are green