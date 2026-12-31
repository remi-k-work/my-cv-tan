# 03: Derive loader PageData builders from the Page read declaration

Part of the [page-reads spec](../spec.md).

**What to build:** Both server and client page-loader source builders derive their read records by mapping every declared **Page read** key to the corresponding adapter read — server `Data` with the resolved language, or the client data RPC client member — with compile-time completeness and no hand-listed read objects. `PageData` keeps its three-effect shape, and all loader signatures and route behavior stay unchanged: contact reads only **Page highlights**, overview reads **Page highlights** and the **Experience** list, education reads **Page highlights** and the education list, and experience details read the **Experience** list. Existing loader tests, route-surface tests, and cross-surface tests pass unchanged.

**Blocked by:** 01 (Page read declaration and server Data adapter)

**Status:** ready-for-agent

- [ ] The server page-loader source builder derives every declared **Page read** from server `Data` using the resolved language; no hand-built read object remains.
- [ ] The client page-loader source builder derives every declared **Page read** from the client data RPC client members; no hand-built read object remains.
- [ ] Missing or extra entries in either loader source builder are compile errors against the declaration.
- [ ] `PageData` shape, loader signatures, and per-page lazy reads are unchanged: contact requests only **Page highlights**; overview and education request their required pairs.
- [ ] Existing loader tests, route-surface tests, and cross-surface tests pass unchanged.
- [ ] Typecheck, lint, and tests are green before the commit.
