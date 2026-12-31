# 02: Derive the data RPC surface from the Page read declaration

Part of the [page-reads spec](../spec.md).

**What to build:** The data RPC member list stays an explicit, exhaustively-keyed record referencing the **Page read** declaration's value schemas wrapped for optional availability, with compile-time checks for missing, extra, or renamed members. The RPC handler layer derives by mapping every declared **Page read** key to the matching server `Data` reader with the negotiated language resolved when the handler executes, preserving ADR-0006's per-data-entry language resolution. The endpoint path, protocol, member names, lazy per-read behavior, and client interface stay unchanged. A declaration-driven RPC adapter test walks every declared **Page read** through the real HTTP handler using an in-process RPC client and a stub `Data` layer, asserting language forwarding, optional availability results, and successful round-trip values.

**Blocked by:** 01 (Page read declaration and server Data adapter)

**Status:** ready-for-agent

- [ ] Data RPC members are an explicit keyed record referencing the declaration schemas; missing, extra, or renamed members fail typechecking against the declaration.
- [ ] The RPC handler layer is derived from the declared keys, resolves the negotiated language per data entry, and forwards to the matching `Data` reader; no hand-listed per-read handler bodies remain.
- [ ] Endpoint path, protocol, member names, client methods, and lazy per-read semantics are unchanged.
- [ ] A declaration-driven in-process RPC adapter test covers every declared **Page read**, including language forwarding, available and unavailable `Option` results, and success shape.
- [ ] Existing RPC, contact-me, captcha, machine-document, and route-surface tests pass unchanged.
- [ ] Typecheck, lint, and tests are green before the commit.
