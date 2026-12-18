# ADR-0009: Feature folders group files by layer and role

Status: accepted
Date: 2026-12-18

## Context

Feature folders group files by **layer and role**, matching
`src/features/captcha` and `src/features/experience`.

## Decision

```text
src/features/<feature>/
  domain/
    constants.ts   feature-local constants (shared within the feature)
    models.ts      the contracts that cross a module or feature boundary
    helpers.ts     shared pure helpers within the feature
    <builder>.ts   subject-specific pure builders, one per responsibility
    __tests__/     pure domain tests
  services/        Effect services (Context.Service) and their __tests__/
  ui/              React components (when the feature renders UI)
  hooks/           React hooks (when needed)
  rpc/             RPC client/server definitions (when needed)
  http/            HTTP handlers (when needed)
  state/           client state/atoms (when needed)
```

The layout follows these rules:

- `domain/` holds pure models, constants, helpers, and builders; `services/`
  holds Effect services and runtime boundaries.
- Framework/runtime adapters that bridge a feature to TanStack or the runtime,
  such as `run-head.ts`, sit at the feature root alongside `hooks/`, `rpc/`, or
  `ui/`.
- A module that only feeds one builder folds into it. `escape.ts`,
  `fallback.ts`, `twin-nav.ts`, and `site-nodes.ts` were each smaller than the
  file they served and existed to be named, not to be reused.
- A `constants.ts` earns its place only by holding constants genuinely shared
  within the feature. Hoisting single-use constants out of the behaviour that
  reads them is ritual, not clarity.
- A helper belongs in the domain (`src/domain/helpers.ts`) only when two
  different features read it and its name means the same thing to both.
  `inlineText` qualifies; `excerpt` does not, because only `experience` reads
  it.

## Consequences

- A feature's file list reads as a table of responsibilities rather than a
  stack of folders.
- Adding a page or a surface means touching one place rather than two parallel
  records.
- File placement is independent of the Effect-module idiom governed by
  ADR-0008 and the service/projection boundary governed by ADR-0003.
