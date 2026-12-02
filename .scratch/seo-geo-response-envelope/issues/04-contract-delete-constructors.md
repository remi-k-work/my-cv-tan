# 04: Contract: delete the seven constructors and walk the matrix in the enforcement test

**What to build:** one vocabulary remains. The seven per-document constructors are deleted, and the cross-surface enforcement test that used to build one response per constructor to prove the English-and-no-`Vary` guarantee instead walks the seam's used cells — every kind × outcome pair that has a caller — asserting the shared invariants once per cell. A future document kind joins the guarantee by existing, not by editing a list.

**Blocked by:** 02 (Serve the Discovery documents through the seam), 03 (Serve the Twins through the seam)

**Status:** resolved

- [x] None of the seven constructor symbols survive anywhere in the codebase, production or test
- [x] The enforcement test iterates the seam's used cells (twin ok/notFound/unavailable, txt ok/unavailable, xml ok/unavailable) and asserts Content-Language pinned to English and no `Vary` once per cell
- [x] The cross-surface identity test's advertised-twin-URL comparison still holds: the URL the head advertises equals the Content-Location the seam derives
- [x] Type-check, full test suite and lint are green
- [x] Per-document envelope assertions in the discovery and twin route tests remain, unchanged in substance — they now pass through the seam

## Comments

Applied. `src/lib/http.ts` is now the seam plus the negotiated-HTML header builder and the shared
directives: the seven constructors and their private header builders (`txtHeaders`,
`SITEMAP_HEADERS`, `markdownHeaders`, `mdFailureResponse`) are gone, along with the legacy copy of
the sitemap's unavailable XML and the imports only they used (`Option`, `absoluteUrl`,
`SITEMAP_INDEX`). The enforcement test's five-constructor loop became a typed walk over the seven
used cells (`ReadonlyArray<MachineDocumentRequest>`): twin ok/notFound/unavailable, txt
ok/unavailable, xml ok/unavailable, asserting English and no `Vary` once per cell. The identity test
now builds its advertised-twin comparison through the seam (static and detail Twins), hoisting the
repeated detail identity; its assertion — head URL equals derived `Content-Location` — is unchanged.

Every per-document route assertion survived untouched and still passes: discovery documents (26
tests incl. HEAD parity), twin document routes, and the cross-surface identity test. Gate: type-check
clean, full suite 37 files / 275 tests, lint clean.

Code review tightened the matrix walk. The cells are now keyed by `MachineDocumentKind` in a
`Record`, so adding a media family is a compile error until the guarantee names its cells — the
ticket's "joins the guarantee by existing" made as strong as the type system allows. The assertion
now pins the literal `"en"` rather than `DEFAULT_LANGUAGE` (the seam derives from that same
constant, so comparing against it was circular), and each cell reports its `kind/outcome` on
failure. Declined: branding `contentLocation` (settled plain-value signature), table-driving the
seam (its two cascades read different axes), the unused `notFound` cells (deliberate full matrix),
and scrubbing the closed `.scratch/seo-geo` effort's historical prose.