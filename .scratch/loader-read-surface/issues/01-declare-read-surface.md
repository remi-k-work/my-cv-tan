# 01: Declare the loader read surface once

**What to build:** Add `PageReads` to `src/features/data/domain/models.ts` as the single declaration of the three
localized datasets a page loader reads. Annotate `Data`'s `make` with a derived reader type and derive `PageData<E>`
from `PageReads`. Leave the server/client source literals, RPC group, and handler layer explicit so the existing
compile chain catches a forgotten dataset. No casts, no behavior change.

**Status:** implemented

- [x] `src/features/data/domain/models.ts` exports `PageReads` keyed by `randomPageHighlights`, `experienceList`,
      and `educationList`.
- [x] `data.ts` annotates `make` with the local mapped reader type and keeps the flat method shape.
- [x] `loaders/pages.ts` derives `PageData<E>` from `PageReads` and drops the unused list imports.
- [x] `runServerPageLoader`, `clientLoader`, `RpcData`, `RpcDataLayer`, `DiscoveryDocuments`, and `TwinDocuments` are
      unchanged.
- [x] `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, and `git diff --check` pass.
- [x] No test file, glossary term, ADR, or cast is added.
- [x] Adding a throwaway key to `PageReads` fails type-check at `Data`, both loader sources, and the test stubs; the
      key was reverted.