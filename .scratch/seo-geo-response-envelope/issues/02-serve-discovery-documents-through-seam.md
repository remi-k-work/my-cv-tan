# 02: Serve the Discovery documents through the seam

**What to build:** every Discovery document a crawler can fetch — robots.txt, sitemap.xml and llms.txt, each including its unavailable (503) fallback — is answered through the new seam. The documents' bytes and headers are identical to what the constructors produced; what changes is that the service names its documents (kind, outcome, body, location) instead of assembling responses. The llms.txt rule that an index advertises no sibling and never links itself holds, now by construction inside the seam rather than by the caller filtering.

**Blocked by:** 01 (Add the envelope seam beside the constructors it replaces)

**Status:** ready-for-agent

- [ ] All Discovery-document responses in the discovery service, ok and unavailable alike, are produced through the seam
- [ ] The llms.txt response still carries the self-excluding Link behavior: no Link header at all for the index itself
- [ ] The discovery route tests pass unchanged: status, Content-Type, Content-Language, Content-Signal, Content-Location, the null-Link rule, no `Vary`, noindex — and HEAD still answers with GET metadata and no body
- [ ] No constructor call remains anywhere in the discovery feature
- [ ] Type-check, full test suite and lint are green