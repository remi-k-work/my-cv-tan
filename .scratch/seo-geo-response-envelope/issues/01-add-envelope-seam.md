# 01: Add the envelope seam beside the constructors it replaces

**What to build:** the response policy for machine-readable documents exists in exactly one place. A single constructor, taking kind and outcome plus the facts only the caller knows (body, the Twin's canonical, the optional content location), derives the entire envelope: status, content type, fixed English, no `Vary`, cache policy, indexing directive, `Retry-After`, link composition, and the discovery-documents-never-link-themselves rule. The full kind × outcome matrix is carried — `twin`/`txt`/`xml` × `ok`/`unavailable`/`notFound` — even though only five cells have callers today. The seven existing constructors stand untouched and nothing calls the seam yet, so the served bytes are unchanged.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The seam exists in the response module as one constructor with the kind and outcome vocabularies, reusing the existing directive constants rather than re-literaling header values
- [x] Every used cell derives the byte-identical envelope the corresponding constructor produces today (status, content type, Content-Language, absence of `Vary`, Cache-Control, X-Robots-Tag, Retry-After on 503, Link set with self-reference filtering, Content-Location)
- [x] The negotiation-HTML header builder and the HTML outage transformer are untouched and keep their own interfaces
- [x] Type-check, full test suite and lint are green with no behavior change on the wire
- [x] No production call site changed; the fold of call sites belongs to tickets 02–04

## Comments

Applied in `src/lib/http.ts`, beside the shared `respond` primitive and ahead of the seven
constructors it will replace. `machineDocument({ kind, outcome, body, canonical?, contentLocation? })`
exports the vocabularies as `MachineDocumentKind` (`twin`/`txt`/`xml`) and `MachineDocumentOutcome`
(`ok`/`unavailable`/`notFound`), and the request shape as `MachineDocumentRequest` — a discriminated
union, so the type itself states that a served Twin names a canonical and a location while a fallback
Twin names at most a location. The seam derives status from outcome, content type from kind, and the
rest from kind × outcome: fixed English, no `Vary`, the cache and indexing directives (only a served
Twin is indexable; every fallback is no-store with noindex, and an unavailable document also states
`Retry-After`), the Link set (canonical-plus-index for a served Twin, index alone for fallbacks and
the sitemap, index-minus-self for a discovery document), and Content-Location. The full 3×3 matrix is
carried even though only five cells have callers today.

Byte-identity was proven with a throwaway parity test (deleted before commit) that compared each used
cell's status, body and full header set against the corresponding constructor — ten comparisons,
identical, including the llms.txt self-exclusion and the twin 404 with and without a location. The
unused cells were smoke-checked for the same outcome policy.

**Code review (Standards + Spec axes) applied three fixes on top.** The not-found policy is now a
`NOT_FOUND_HEADERS` constant beside its `UNAVAILABLE_HEADERS` sibling, used by both the seam and the
legacy not-found constructor, so the interim state states it once. The discovery documents'
never-links-themselves rule is now one rule for the whole family — the `xml` branch no longer
hardcodes the AI-index link, it runs the same self-exclusion as `txt` (byte-identical for the
sitemap, which is never the index). And the twin-ok cell emits its headers in the same order as
`mdResponse`, so even a raw byte dump matches. Parity was re-proven — twelve comparisons including
header order — and the full suite re-ran 275/275 with type-check and lint clean.