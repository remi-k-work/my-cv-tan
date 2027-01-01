# 01: Add the pure route page facts module

Part of the [route-page-facts spec](../spec.md).

**What to build:** Add a new pure `route-page-facts` module in the document-head domain beside the current page-content and route-match modules, as an expand step so nothing breaks yet. It owns one Schema-backed **Page** content contract whose Type is the rich typed content consumed by **Page head** construction and **Structured-data graphs**, and whose decode is the shallow fail-closed identity check — **Page type** discriminators, list shapes, **Experience** slug grammar, and requested-slug agreement — using preserving predicate schemas so list entries are not read and object references stay intact. It also owns the widened match-chain contract with leaf route identity (`routeId`, `fullPath`) and params, and the pure route-facts derivation returning match-derived state (language fallback and supported check, `notFound` status and private flag, root-only chain rejection, all-success chain, fail-closed indexable decision) plus an optional recognized route page: its **Page address** via existing page-family constructors — static addresses for home/education/contact, **Experience** address from its slug and params — with the fallback canonical from route identity when content is missing or malformed, and decoded content only when the leaf decodes. Add domain tests for the moved fail-closed route-match cases, content contract decode preserving references with zero entry reads, route-family recognition and address derivation, fallback canonical, state-plus-optional-content facts, and updated type-level coverage for match-chain input and content/address pairing. Old modules, `DocumentHead`, routes, and headers stay untouched; existing tests stay green.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A new pure `route-page-facts` module lives in the document-head domain with no service, Layer, or new feature folder.
- [ ] One Schema-backed **Page** content contract replaces the need for both the standalone TypeScript union and the parallel shallow loader-data schema, with its Type being the rich typed content.
- [ ] The content contract's decode keeps the shallow fail-closed identity check and preserves list/object references without reading list entries.
- [ ] The match-chain contract widens with leaf route identity (`routeId`, `fullPath`) and params.
- [ ] The pure route-facts derivation returns match-derived state plus an optional recognized route page with **Page address** and optional decoded content.
- [ ] Match-derived state preserves language fallback and supported-language check, not-found status and private flag, root-only chain rejection, all-success chain requirement, and fail-closed indexable rules.
- [ ] Route facts choose the **Page address** through existing page-family constructors for home, education, contact, and **Experience**, with no new path-keyed address table.
- [ ] Missing or malformed content still yields the route's fallback canonical from route identity for the recognized route family.
- [ ] Decoded content is present only when the leaf decodes; state, address presence, and content presence stay distinct facts.
- [ ] Domain tests cover fail-closed route-match cases, content decode reference preservation and zero entry reads, route-family recognition and address derivation, fallback canonical, optional content facts, and updated type-level coverage.
- [ ] Old modules, `DocumentHead`, routes, headers, and existing tests remain unchanged and green.
- [ ] Typecheck, lint, and the full test suite are green.

## Comments
