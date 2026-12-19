# ADR-0006: Data reads take the negotiated language at each data entry

Status: accepted
Date: 2026-12-07

## Context

`Data` selects one of two language assets when a read executes. The selection
calls GT's `getLocale()` inside `selectAsset`, so the module's interface —
`experienceList: Effect<Option<ExperienceList>>` — hides the language it depends
on. Every read re-negotiates the request, the data tests mock
`gt-tanstack-start` to choose a language, and the module exposes
`sourceExperienceList` and `sourceEducationList` so English machine documents
can obtain required data. Those fields duplicate the same asset selection with a
second failure shape.

GT's server `getLocale()` is request-scoped: `gtMiddleware` installs an
`AsyncLocalStorage` store for the request. The problem is therefore not state
leaking between requests. It is that the input is absent from the interface. A
caller cannot tell which language a read will return, a test must replace a
framework module to choose one, and the source family exists to express a second
policy over the same assets.

`DocumentHead` already resolves its language explicitly from the root match
(`headLanguage(matches)`) and asks `Translations` for a `Localizer`. React
renders through GT's hooks as ADR-0003 requires. The hidden read is concentrated
in `Data` and the two data entries that consume it: the server page loader and
the data RPC handler.

The v11 spec chose request-lazy Effects over methods taking a locale override
(decision 2). That kept the loader and RPC shapes identical, but it bought that
convenience with an ambient input and a parallel source family. This ADR
reverses that decision.

## Decision

The negotiated site language is resolved once at each **data entry**, not inside
a read:

- `serverLoader` resolves the request language and builds the three localized
  `PageData` effects with it.
- The data RPC handler resolves the request language when a handler runs and
  passes it to the read.
- A single adapter, `requestLanguage()`, maps GT's request-scoped locale to
  `SiteLanguage`.

`Data` reads take the `SiteLanguage` explicitly:

```ts
randomPageHighlights(language: SiteLanguage): Effect<Option<PageHighlights>>
experienceList(language: SiteLanguage): Effect<Option<ExperienceList>>
educationList(language: SiteLanguage): Effect<Option<EducationList>>
```

The `sourceExperienceList` and `sourceEducationList` members are deleted from
`Data`. Machine-document consumers derive their English required data directly:

```ts
requireData(data.experienceList(SOURCE_LANGUAGE), "experience list");
```

`Localizer` remains the value for projections that translate copy: Page heads,
JSON-LD, and rendered page copy. It is not passed to `Data`, which selects a
dataset but never calls `translate`.

The root loader keeps its own GT locale read because it also needs the raw
locale for `getTranslationsSnapshot` and `GTProvider`. `DocumentHead` keeps
`headLanguage(matches)`. React keeps GT's hooks. There is no router-context
language, no RPC payload field, and no per-request RPC middleware.

## Considered Options

- **Keep the ambient read inside `Data`**: rejected. The interface hides an
  input rather than an implementation, so callers cannot reason about the result
  and tests must mock a framework module. The source family stays as a second
  read policy over the same assets.
- **Pass a `Localizer` to `Data`**: rejected. `Data` only selects an asset by
  language; a Localizer carries a translator that the module never calls. The
  wider value would suggest translation happens where it does not.
- **Resolve once per navigation in router context, then send it with RPC calls**:
  rejected. It adds a context contract and changes every route loader, while the
  RPC handler would trust a client-supplied display preference. The root loader
  and Page heads already have their own explicit paths, so the single read would
  still be split at the head seam.
- **Resolve once per data entry with `SiteLanguage`**: accepted.

## Consequences

- `Data` no longer imports GT or `preferredLanguageFromLocale`; the only request
  read for data is `requestLanguage()`.
- Data tests pass `"en"` or `"pl"` directly and no longer mock
  `gt-tanstack-start`. A read captures the language it was created with, so the
  old "resolve when executed" test becomes an explicit-language test.
- `DiscoveryCatalog` owns the cached English Experience read shared by Discovery
  documents and Twins; `TwinDocuments` owns its cached English Education document
  read. The 503 recovery path is unchanged because `requireData` produces the same
  `RequiredDataError`; successful projections are reused and failed reads remain
  retryable without a redundant lower-level cache.
- `PageData` keeps its three-effect interface; route loaders and `clientLoader`
  do not change.
- An SSR page still performs two locale reads — the root loader for GT and the
  data entry — and a client data navigation resolves the language once per data
  RPC handler it invokes, so a page loader that reads two or three datasets
  resolves it that many times. A router invalidation can rerun the root loader
  as well. The invariant is per data entry, not one per HTTP request.
- ADR-0002's English-only decision is unchanged; its mechanism is direct
  consumer-side derivation instead of `Data`'s deleted source-read family.
- ADR-0003 is unchanged. `Data` remains an Effect module; this decision removes
  ambient state from its reads rather than adding a new runtime seam.

## Revisit trigger

Revisit if TanStack exposes a request context that route loaders and server
routes already share, or if a third data entry appears; one per-navigation
resolution might then be worth the wider contract. Revisit the `SiteLanguage`
choice if `Data` starts translating copy rather than selecting a dataset.

## Amendment (2026-12-19)

ADR-0010 migrated the site to General Translation v12. The v11 mechanics this
record describes are no longer present: the request `gtMiddleware` was removed,
there is no manual root provider or translation snapshot, the root loader
returns only the negotiated site language instead of carrying translations for
`GTProvider`, and `Translations` was replaced by explicit dictionary-backed
localizers. `requestLanguage()` still maps GT's request-scoped locale to
`SiteLanguage`. The decision that each data entry resolves the negotiated
language and passes it explicitly to `Data` reads remains intact.
