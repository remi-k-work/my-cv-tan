# ADR-0010: General Translation v12 uses the official integration, tagged translations, and explicit localizers

Status: accepted
Date: 2026-12-19

## Context

The v12 General Translation packages removed the v11 APIs this site used:
manual `initializeGT`, request `gtMiddleware`, the manual root provider and
translation snapshot, the string-call `gt("...")` translator, and legacy
catalog helpers. The dependency upgrade therefore left the repository unable to
type-check or build. v12 is tagged-template-first, stores dictionaries as
hash-keyed **Message trees**, and ships an official TanStack Start integration.

The site also has two constraints that a framework-owned translation runtime
does not satisfy on its own. Page heads, structured-data graphs, and Twins
translate through pure projections that receive an explicit **Localizer**
(ADR-0003), and machine surfaces must remain English-only source projections
(ADR-0002). Those paths cannot read GT's ambient request state or global cache.
The catalogs must stay committed local files with no GT cloud project,
credentials, or runtime translation service.

## Decision

Use the official v12 TanStack Start integration and keep the translation seams
explicit:

- Register `gtTanstackStart` with `loadTranslationsPath: "src/lib/gt-translations.ts"`
  in the Vite plugin list, and call `setupRouterGTIntegration` from the router
  factory. The integration owns request locale negotiation, dictionary loading,
  the root provider, and the condition store. The manual initializer, request
  middleware, and root snapshot/provider plumbing are removed.
- Keep `src/lib/gt-translations.ts` as the single loader and localizer seam.
  Dictionaries are loaded through a static per-locale import map and validated
  as string-or-message-tree values. Explicit localizers are built with v12
  `createMessages` at a fixed locale and a dictionary lookup keyed by the
  lookup options' `$_hash`; they never consult ambient GT state or the global
  `I18nCache`. `SOURCE_LOCALIZER` uses `lookupSource` so source projections format
  message trees without translation lookup. The module also exports the loader as
  its default, because the generated config probes `default` before
  `loadTranslations`.
- Use tagged templates (`t` from `useGT()`) for immediate component, loader,
  head, and UI prose. Use registered `msg` messages with `m`/`M` and
  `useMessages()` for stored domain copy and helper-owned messages, with typed
  `${{ ... }}` holes. `Translate` is v12 `M`. Dynamic labels are complete
  messages rather than concatenated translated fragments.
- Accept the integration's native full-page locale reload. The language changer
  writes the locale through `useSetLocale()` and renders the current flag
  directly, without transitions, router invalidation, or a reload override.
- Leave the GT compiler at its default disabled mode (`type: "none"`). Do not
  add a Babel transform, auto-JSX injection, or a direct compiler dependency.
- Keep the committed `src/_gt/en.json` and `src/_gt/pl.json` catalogs as the
  single copy source of truth. Migrate and reconcile them locally with
  `gt migrate --local`, `gt:validate`, `gt:generate`, and `gt:check`; no GT cloud
  workflow is part of building or running the site.

## Considered Options

- **Keep a v11 compatibility wrapper around v12**: rejected. It would preserve
  the removed string-call API and ambient plumbing instead of making the v12
  tagged-template and message-tree semantics explicit.
- **Resolve localizers from ambient GT hooks or the global cache**: rejected.
  Pure projections and tests would couple to the current request locale, and
  source projections would lose their lookup bypass.
- **Enable the GT compiler in this migration**: rejected. No measured need
  justified adding a Babel pass, auto-JSX injection, or another dependency while
  replacing the runtime integration.
- **Manage catalogs through GT cloud translations**: rejected. The site must
  build and run from committed local dictionaries without credentials or a
  runtime service.
- **Enable locale-prefixed routes to simplify the switch**: rejected. Single-URL
  language negotiation remains governed by ADR-0001.
- **Official integration, explicit localizers, tagged templates, native reload,
  disabled compiler, local catalogs**: accepted.

## Consequences

- The root loader returns only the negotiated site language; `<html lang>`,
  response headers, and document language state stay aligned without carrying
  translation snapshots.
- Immediate UI copy and shared domain copy have distinct, visible authorships:
  `t` templates for component prose, registered `msg` values rendered through
  `M` for domain and helper copy.
- Tests initialize the v12 provider and condition store against the committed
  dictionaries and keep their existing route-surface, translation-runtime,
  domain/cross-surface, and dictionary-coverage seams. The coverage suite checks
  v12 message-tree values, key parity, non-empty values, the identity
  allowlist, and rendered Polish and English output.
- `npm run gt:check` fails when source call sites and committed catalogs drift;
  adding copy requires editing the source message, generating catalogs, and
  supplying its Polish translation.
- Machine surfaces stay English and independent of negotiation through
  `SOURCE_LOCALIZER` and explicit source reads, preserving ADR-0002.
- ADR-0006 is amended to mark its stale v11 mechanics while its decision that
  data reads take the negotiated language at each data entry remains intact.
- ADR-0003's hook ownership remains accurate: React components use GT's v12
  hooks while pure projections keep injected localizers.

## Revisit trigger

Revisit the compiler stance if a measured bundle or extraction need requires
compile-time transforms. Revisit explicit localizers if GT exposes a supported
request-independent renderer that remains stable across runtime and test
environments, or if a request context makes one navigation-wide resolver
practical.
