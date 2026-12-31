# 01: Introduce the Page read declaration and key the server Data adapter

Part of the [page-reads spec](../spec.md).

**What to build:** One shared **Page read** declaration owns the read keys and value schemas for **Page highlights**, the **Experience** list, and the education list; the `PageReads` contract type derives from it and the previous standalone contract module is removed. The server `Data` adapter remains the sole owner of asset imports, decoding and validation (including **Experience** slug-parity checks), and random **Page highlights** selection, and its reader record is keyed by every declared **Page read** so a missing or extra adapter entry is a compile error. Existing **Page read** behavior, language capture, and the `Data` service interface shape stay unchanged; existing RPC and loader code keeps compiling against the derived `PageReads` type; existing data tests pass unchanged.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] One shared **Page read** declaration names each read and its value schema; `PageReads` is derived from that declaration with no parallel hand-maintained type record.
- [ ] The previous standalone contract module is removed and all consumers import the derived type from the declaration.
- [ ] The shared declaration contains no asset imports, labels, asset hints, or behavior hooks.
- [ ] The server `Data` adapter owns the asset pairs, schema decoding and validation, **Experience** slug-parity checks, and random **Page highlights** choice, keyed by every declared **Page read**.
- [ ] Missing or extra entries in the server adapter reader record are compile errors against the declaration.
- [ ] Existing `Data` tests pass unchanged, covering localized values, slug parity, random selection, and language capture.
- [ ] Typecheck, lint, and tests are green before the commit.
