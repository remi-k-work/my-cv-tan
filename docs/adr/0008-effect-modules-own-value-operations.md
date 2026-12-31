# ADR-0008: Effect modules own value operations

Status: accepted
Date: 2026-12-18
Amended: 2026-12-31

## Context

The previous policy allowed plain TypeScript wherever a value was merely read.
That rule encouraged mixed idioms: agents optimizing code toward Effect could replace
`Array`, `Option`, and other Effect operations with native methods, optional
chaining, nullish coalescing, or early returns simply because the native version
was shorter. The composition threshold was therefore working against consistent
Effect usage rather than protecting readability.

Effect provides useful modules beyond the collection operations named by the
old ADR, including `Result`, `DateTime`, and HTTP utilities such as `Cookies`.
An allowlist would hide that breadth, so agents must discover the applicable
module rather than memorize a fixed set of examples.

ADR-0003 remains unchanged: pure projections stay pure. Using Effect's data and
composition modules does not mean wrapping values in an `Effect` or introducing
a runtime.

## Decision

**Effect modules own value operations in all repository-owned TypeScript and
TSX.** Before using a native JavaScript or TypeScript operation or writing a
helper, check the installed Effect documentation, exports, and source for a
module with the required semantics. When a suitable module exists, use it—even
for one field, one fallback, or one collection operation, and even when native
syntax is shorter.

Never replace an Effect operation with native code merely to reduce ceremony.
A read, a single step, or an early return is not a reason to fall back.

Stability annotations never gate adoption. Any module an Effect package exports —
including `experimental` and `unstable` tiers — is adoptable when it provides the
required semantics. API churn is absorbed by upgrades and pinned behavior tests,
never by withholding adoption or re-implementing the module.

The following examples are **not exhaustive and not an allowlist**:

- Values and composition: `Array`, `Option`, `Either`, `Result`, `Predicate`,
  `Match`.
- Collections, text, and semantics: `Record`, `HashMap`, `HashSet`, `String`,
  `Equal`, `Equivalence`, `Order`.
- Specialized capabilities: `DateTime`, `Cookies` from `effect/http`, and any
  other applicable module provided by the installed Effect packages.

In particular:

- Use `Array` for construction, lookup, transformation, filtering, searching,
  slicing, and aggregation instead of native array methods when it provides the
  operation.
- Use `Option` for nullish or optional values. Do not substitute optional
  chaining or nullish coalescing when `Option` can express the read or fallback.
- Use `Record`, `HashMap`, and `HashSet` for owned records, maps, and sets where
  their semantics fit; do not default to `Object`, `Map`, or `Set` operations.
- Use `String` and other focused modules for operations they provide.
- Use `Predicate` for runtime type guards and reusable or composed predicates.
  Do not write a custom guard when `Predicate` already provides it. Use `Schema`,
  not `Predicate`, to parse and validate untrusted input.
- Use `Match`, `Option.match`, `Either.match`, or `Result.match` for
  data-dependent branching. Native statement-level control flow remains
  available when no suitable data abstraction models it cleanly.
- Use `Equal` or an explicit `Equivalence` for value equality and `Order` for
  ordering where applicable. Native comparison operators remain available for
  reference identity, primitive control flow, and external-API semantics when
  an Effect combinator would change the meaning.

Native syntax is still used for language mechanics and for operations with no
suitable Effect equivalent. Platform and third-party APIs may be called
directly when Effect provides no equivalent or when the external contract
requires its own types. Convert a nullable or undefined result to `Option` at
that boundary instead of allowing native nullish handling to spread through the
surrounding code.

This rule applies to production code, pure projections, services, UI components
and helpers, scripts, and tests. Tests must not teach the opposite convention.
It does **not** justify `Effect.gen`, a service, or an Effect runtime around a
pure value transformation.

## Considered Options

- **Effect for composition, native TypeScript for reads**: rejected. The old
  threshold was subjective and actively encouraged agents to remove Effect
  modules from simple operations.
- **An exhaustive list of approved Effect modules**: rejected. It would age as
  Effect evolves and discourage discovery of modules not named in the list.
- **Wrap pure projections in `Effect` for uniformity**: rejected. ADR-0003's
  service/runtime boundary is independent of the choice of pure data utilities.
- **Effect-module discovery before native operations**: accepted.

## Consequences

- New and edited code must follow this rule immediately, including when an edit
  touches existing native-style code.
- Conversion of the remaining repository is a separate migration; it is not
  part of this documentation change.
- Targeted lint restrictions may follow where they can enforce the rule without
  rejecting legitimate platform and third-party boundaries. This ADR, not the
  lint configuration, is the source of truth.
- Feature-file layout is governed independently by ADR-0009.
- Modules from any stability tier may be imported; no commit justification for
  the tier is required.
