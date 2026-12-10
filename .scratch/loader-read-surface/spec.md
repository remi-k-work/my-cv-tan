# Declare the loader read surface once

Status: implemented
Date: 2026-12-10
Scope: Name the three localized datasets a page loader reads exactly once, derive `PageData` and `Data`'s service
contract from that name, and let the existing runtime literals become compile-coupled. Published output, RPC wire
names, and loader behavior stay unchanged.

## Problem Statement

The same three dataset reads — `randomPageHighlights`, `experienceList`, `educationList` — are enumerated by hand in
five places:

- `Data`'s `make` result (`src/features/data/services/data.ts`), whose service shape is inferred;
- `PageData<E>` (`src/loaders/pages.ts`), which restates the names as deferred effects;
- `runServerPageLoader`'s source literal (`src/loaders/pages.server.ts`);
- `clientLoader`'s source literal (`src/loaders/pages.ts`);
- `RpcData` / `RpcDataLayer` (`src/features/data/rpc/`).

`PageData` mirrors `Data`'s read members without deriving from them. Adding a dataset therefore means editing a list
whose staleness is not caught where the change is made: `PageData` can silently omit a read the service already offers,
or the service can silently lack a read `PageData` demands.

## Solution

Declare the read set once as `PageReads` in `src/features/data/domain/models.ts`: the value type of each dataset keyed
by its dataset name. Then derive the two consumers that currently restate it:

- `Data`'s `make` is annotated with a local mapped reader type, so the service must implement every `PageReads` key.
- `PageData<E>` becomes `{ readonly [K in keyof PageReads]: Effect.Effect<Option.Option<PageReads[K]>, E> }`.

The runtime literals stay explicit and cast-free, but become impossible to forget. Adding a dataset fails first in
`data.ts` (missing service method) and in both loader source literals. The client literal is the hinge: it must call
`client.<dataset>()`, which only exists once `RpcData` declares the tag, which in turn forces `RpcDataLayer` to handle
it. The RPC lists do not need to be derived to be safe; they need the client literal to stay explicit and type-checked.

This is behavior-preserving. Published metadata, JSON-LD, URLs, canonical and Twin links, statuses, headers, Twins,
sitemap, **AI index**, and fallback bodies remain the same, and the RPC transport is untouched.

## Implementation Decisions

- Add `PageReads` to `src/features/data/domain/models.ts`, the contract that crosses the data feature into loaders.
- In `src/features/data/services/data.ts`, declare a local (non-exported) mapped reader type
  `{ readonly [K in keyof PageReads]: (language: SiteLanguage) => Effect.Effect<Option.Option<PageReads[K]>> }` and
  annotate `make` with it. Keep `Data`'s flat method shape; do not add an aggregate `reads(language)` method.
- In `src/loaders/pages.ts`, derive `PageData<E>` from `PageReads` and drop the now-unused list imports. Keep
  `PageState` and every loader unchanged.
- Leave `runServerPageLoader`, `clientLoader`, `RpcData`, `RpcDataLayer`, `DiscoveryDocuments`, `TwinDocuments`, and
  the test stubs unchanged.
- No cast, no new test file, no glossary term, no ADR.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. The loader seam is `PageData` handed to
`loadIndex` / `loadEducation` / `loadContact`, and the existing tests already build it.

- `src/loaders/__tests__/pages.test.ts` and `src/routes/__tests__/-surfaces.test.ts` keep their `PageData` literals;
  they now type-check against the derived shape.
- `src/testing/data.ts` and the service stubs keep implementing `Data["Service"]` unchanged.
- Verified with `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, and `git diff --check`.

## Out of Scope

- The per-page read subsets (`loadIndex` / `loadEducation` / `loadContact` choosing datasets).
- An aggregate `Data.reads(language)` method or moving `PageData` into the data feature.
- Deriving `RpcData` from a schema record, or otherwise changing RPC transport, tags, or handler typing.
- Changing `PageState`, published output, Twins, Discovery documents, or runtime behavior.
- A new test file, glossary term, or ADR.

## Further Notes

- The compile chain that replaces the fifth list: `PageReads` → `PageData` → `clientLoader`'s literal →
  `RpcDataClient.<dataset>()` → `RpcData`'s tag → `RpcDataLayer`'s handler.
- Verified by adding a throwaway key to `PageReads` and running `npm run type-check`: the compiler reported the
  missing key in `data.ts`, `runServerPageLoader`'s source, `clientLoader`'s source, and every test/service stub, then
  the throwaway was reverted.
- Surfaced by the 2026-12-10 architecture review as candidate 2, "Declare the loader read surface once."