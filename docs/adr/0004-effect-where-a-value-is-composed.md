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
lookup with a fallback, and the pipeline said so less plainly than an
early return would have.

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

The test is whether removing the pipeline would lose a *step* or merely lose a
*wrapper*. If every stage would collapse into one expression, the wrapper was
ceremony.

This supersedes the `seo-geo-optimization` decision Q8 ("only delete code; do
not rewrite them as plain TypeScript"). ADR-0003 is unchanged and still
governs the services/projections boundary; this ADR governs the idiom inside
the pure projections.

## Consequences

- A pure builder reads as the sequence of decisions it makes, not as the
  combinators it used to get there.
- `route-head.ts` lost three pipelines and gained nothing else; its tests,
  including the `routeHead`/`headRobots` parity check, pass unmodified.
- The line is a judgement, not a rule a linter can check, so future edits
  reason about it rather than apply it mechanically.
- Revisit if the pure projections start needing an Effect runtime again, which
  would make them projections in name only.