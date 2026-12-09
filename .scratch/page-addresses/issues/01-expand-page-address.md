# 01: Expand the Page address projection and family constructors

**What to build:** A language-invariant **Page address** that names a page's canonical path, **Canonical URL**, **Twin** path, and **Twin URL**, with one shared pairing and one constructor per page family. **Static page** and **Experience** projections expose the address without changing published output.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] A pure **Page address** type exposes `path`, `canonical`, `twinPath`, and `twinUrl`; `canonical` and `twinUrl` are absolute, `path` and `twinPath` are relative; the type is generic over path type and has no page-family discriminant.
- [x] A shared page-address module owns the pairing and imports only the URL codec; it is plain TypeScript, not an Effect service, and introduces no cycle.
- [x] `staticPageAddress` reads the authored Twin path from the fixed settings, so the home `/index.md` exception stays explicit; `staticPage` composes the address and keeps its localized copy.
- [x] `experiencePageAddress` takes only a slug and derives both paths through the experience path codec; **Experience page reference** composes it with localized title and language, **Experience page identity** keeps its description, **Experience** value, and screenshot, and **Experience listing** reads `twinUrl`.
- [x] **Page identity** keeps title, description, and language and sources its canonical declaration from the Page address type without gaining Twin facts.
- [x] The focused Experience page identity suite asserts `twinUrl` and address composition; the existing suite and type-check pass, and published output is unchanged.
