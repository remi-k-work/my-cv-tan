# ADR-0004: Effect where a value is composed, plain TypeScript where it is read

Status: accepted
Date: 2026-12-01

## Context

ADR-0003 drew the boundary between services and pure projections, and the
`seo-geo-optimization` pass added a second rule on top of it: keep Effect
idioms (`Match`, `HashMap`, `Option`, `Array`) in pure builders, and do not
rewrite them as plain TypeScript. That second rule was written while the
surface was being simplified, to stop one cleanup from becoming a rewrite.

Two passes later the rule had stopped describing the code. `headLanguage` read
one optional field with an English fallback through a four-stage
`pipe(Array.head → Option.flatMap → Option.map → Option.getOrElse)`.
`isIndexableMatchChain` reached for `Array.every` and `Array.drop` over
synchronous array predicates. `routeHead`'s tail routed one branch per state
through `Option.fromNullishOr → Option.filter → Option.map →
Option.getOrElse`. In each case the machinery composed nothing: the code was a
lookup with a fallback, and the pipeline said so less plainly than an early
return would have.

Meanwhile the places Effect genuinely earns its keep were untouched and
unmistakable: the `Option`/`Array` algebra in the Markdown format module, the
`HashMap` merge in the JSON-LD serializer, `Array.match` over non-empty lists
in the builders, and the `Option` lifts in the URL and image projections.

## Decision

Effect is used where a value is **composed**, and plain TypeScript is used
where a value is **read**.

- Composing: a chain of transformations over a maybe, a list, a record or a
  map; a merge by key; a non-empty-list branch; a filter-and-map pipeline.
  These keep their Effect modules.
- Reading: one field lookup, one null check, one fallback. These use native
  syntax — optional chaining, `??`, `every`, `slice`, an early `return`.

The test is whether removing the pipeline would lose a _step_ or merely lose a
_wrapper_. If every stage would collapse into one expression, the wrapper was
ceremony.

A codec's own answer is not ceremony. `Schema.decodeUnknownOption` returns an
`Option` because that is what it returns; unwrapping it once with
`Option.getOrUndefined` is a read, not a pipeline. Guard the input first with a
plain early return, then unwrap the codec once.

This supersedes the `seo-geo-optimization` decision Q8 ("only delete code; do
not rewrite them as plain TypeScript"). ADR-0003 is unchanged and still
governs the services/projections boundary; this ADR governs the idiom inside
the pure projections.

## Decision: feature file layout

Feature folders group files by **layer and role**, matching `src/features/captcha` and `src/features/experience`:

```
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

Rules it carries:

- `domain/` holds pure models, constants, helpers, and builders; `services/` holds Effect services and runtime boundaries.
- Framework/runtime adapters that bridge a feature to TanStack or the runtime (such as `run-head.ts` / `run-head.server.ts`) sit at the feature root alongside `hooks/`, `rpc/`, or `ui/`.
- A module that only feeds one builder folds into it. `escape.ts`, `fallback.ts`, `twin-nav.ts` and `site-nodes.ts` were each smaller than the file they served and existed to be named, not to be reused.
- A `constants.ts` earns its place only by holding constants genuinely shared _within_ the feature. Hoisting single-use constants out of the behaviour that reads them is ritual, not clarity.
- A helper belongs in the **domain** (`src/domain/helpers.ts`) only when two different features read it and its name means the same thing to both. `inlineText` qualifies; `excerpt` does not, because only `experience` reads it.

## Consequences

- A pure builder reads as the sequence of decisions it makes, not as the
  combinators it used to get there.
- `route-head.ts` lost three pipelines and gained nothing else; its tests,
  including the `routeHead`/`headRobots` parity check, pass unmodified.
- A feature's file list reads as a table of responsibilities rather than a
  stack of folders, and adding a page or a surface means touching one place
  rather than two parallel records.
- The line is a judgement, not a rule a linter can check, so future edits
  reason about it rather than apply it mechanically.
- Revisit if the pure projections start needing an Effect runtime again, which
  would make them projections in name only.
