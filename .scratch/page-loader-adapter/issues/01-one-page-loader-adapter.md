# 01: One page loader adapter

**What to build:** The three route-facing page loaders share one private adapter that chooses the server or client branch. Each loader becomes a one-line binding of its pure page loader. The index route passes the cancellation signal first; education and contact keep their current call shape. Request binding, language resolution, Data/RPC source construction, logging, fallback tracking, Page state, and published output stay unchanged.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] One private adapter owns the server/client branch selection, and all three route-facing loaders are one-line bindings of their pure page loaders.
- [x] Page-specific arguments follow the cancellation signal; the index route passes the signal first, while education and contact call sites stay unchanged.
- [x] The server branch still delegates through `serverLoader` and keeps `RequiredDataError`; the client branch still delegates through `clientLoader` and keeps `RequiredDataError | RpcClientError`.
- [x] `serverLoader`, `runServerPageLoader`, `clientLoader`, `PageData`, and the pure page loaders are unchanged.
- [x] The adapter is not exported; no new service, layer, injection point, public type, ADR, glossary entry, or conventions change is added.
- [x] The adapter carries a short comment stating its job.
- [x] Existing tests pass unchanged; `npm run type-check`, `npm test -- --run`, `npm run lint`, and `npm run build` pass.
- [x] `npm run gt:validate` and `npm run gt:check` pass; `git diff --check` passes.
