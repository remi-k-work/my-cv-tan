# 04: Contract: delete the seven constructors and walk the matrix in the enforcement test

**What to build:** one vocabulary remains. The seven per-document constructors are deleted, and the cross-surface enforcement test that used to build one response per constructor to prove the English-and-no-`Vary` guarantee instead walks the seam's used cells — every kind × outcome pair that has a caller — asserting the shared invariants once per cell. A future document kind joins the guarantee by existing, not by editing a list.

**Blocked by:** 02 (Serve the Discovery documents through the seam), 03 (Serve the Twins through the seam)

**Status:** ready-for-agent

- [ ] None of the seven constructor symbols survive anywhere in the codebase, production or test
- [ ] The enforcement test iterates the seam's used cells (twin ok/notFound/unavailable, txt ok/unavailable, xml ok/unavailable) and asserts Content-Language pinned to English and no `Vary` once per cell
- [ ] The cross-surface identity test's advertised-twin-URL comparison still holds: the URL the head advertises equals the Content-Location the seam derives
- [ ] Type-check, full test suite and lint are green
- [ ] Per-document envelope assertions in the discovery and twin route tests remain, unchanged in substance — they now pass through the seam