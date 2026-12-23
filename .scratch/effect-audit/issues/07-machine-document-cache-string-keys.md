Type: task
Status: resolved

## Question

Simplify `MachineDocumentCache` in `src/lib/http/machine-document-cache.ts` by removing the custom `RecoveryCacheKey` class that implements manual `Equal`/`Hash` for a string-derived cache key.

Per AGENTS.md, prefer Effect's built-in `Hash.string`/structural equality for strings over custom `Equal`/`Hash` implementations. `Cache.makeWith` doesn't accept custom `Hash`/`Equal`, so the key type drives equality/hash semantics.

## Answer

Replaced `Cache.makeWith` + `RecoveryCacheKey` (custom class implementing `Equal.Equal` and `Hash.Hash`) with `Cache.make` using plain `string` keys:

- Removed the `RecoveryCacheKey` class and `Equal`/`Hash` imports
- `Cache.make<string, MachineDocumentResponder>` uses Effect's built-in `Hash.string` for key hashing and structural string equality
- Added a `Map<string, RecoveryDocument>` side table so `Cache.make`'s lookup can rebuild `machineDocumentResponse(document)` on a cache miss (the lookup receives only the key string)
- `prepareRecovery` stores the document in the side table, then calls `Cache.get(recoveryResponses, recoveryCacheKey(document))`
- `recoveryCacheKey` (kind:outcome:contentLocation, excluding body) is unchanged — it's still the cache key, now passed directly as a string

Behavior preserved: all 4 existing `machine-document-cache.test.ts` tests pass, typecheck clean, lint clean, full suite (230 tests) passes.
