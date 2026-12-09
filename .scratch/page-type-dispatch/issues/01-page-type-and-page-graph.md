# 01: Promote Page type and collapse Structured-data graph selection

**What to build:** A shared **Page type** taxonomy and one `pageGraph({ identity, content })` interface. The four graph builders become implementation, Page head calls the dispatcher for all four pages, and the graph suite crosses the new seam. Published output stays unchanged.

**Blocked by:** None (can start after spec approval)

**Status:** implemented

- [x] `StaticPageType` and `PageType` live in `domain/models.ts`; `domain/pages.ts` imports `StaticPageType` and no longer declares it; `StaticPageProjection` and `StaticPageSettings` use it.
- [x] **Page type** is defined in `GLOSSARY.md` and is not added to `PageIdentity`.
- [x] `pageGraph({ identity, content })` is the only exported graph builder; `PageGraphContent` covers `overview`, `education`, `contact`, and `experience`; the Experience content carries the **Experience** and its **Image facts** screenshot.
- [x] `homeGraph`, `educationGraph`, `contactGraph`, and `experienceGraph` are no longer exported; the private page-node helper is renamed from `pageGraph` to `pageNodes`; the private page-node input vocabulary no longer shapes the public interface.
- [x] Page head calls `pageGraph` for all four pages while still exporting the four old head builders in this ticket; published metadata, JSON-LD values, URLs, and copy are unchanged.
- [x] `page-graphs.test.ts` crosses `pageGraph` for all four Page types and preserves its existing assertions, including page-node mapping, related links, empty collections, social-card image omission, employer organizations, role normalization, education descriptions, and `siteNodes`.
- [x] `npm test -- --run` and `npm run type-check` pass.
