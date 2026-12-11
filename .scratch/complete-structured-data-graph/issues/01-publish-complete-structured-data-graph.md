# 01: Publish complete Structured-data graphs through pageGraph

**What to build:** Deepen `pageGraph` so it returns the complete **Structured-data graph** for its existing **Page identity**, **Localizer**, and page-content inputs. The **Page head** consumes that graph directly, site-entity construction becomes private, and focused tests prove site-first composition and lossless shared-person merging through the public interface. Published JSON-LD remains unchanged.

**Blocked by:** None (can start immediately).

**Status:** implemented

- [x] `pageGraph` returns the complete JSON-LD object with site entities first, page-specific entities second, and one shared-entity merge.
- [x] The **Page head** no longer composes site entities or invokes the lower-level merge.
- [x] Site-entity construction is private; no new module, registry, or Effect runtime dependency is introduced.
- [x] Page-graph behavior tests inspect the complete `@graph`, including a real contact composition with site-first order and a merged person retaining site facts and `contactPoint`.
- [x] The generic merge test still pins shared `@id` merging, undefined-field handling, anonymous-node separation, and first-occurrence order.
- [x] Existing cross-surface and route-surface expectations pass unchanged.
- [x] Type-checking, the full test suite, linting, translation checks, the production build, and the whitespace diff check pass.
