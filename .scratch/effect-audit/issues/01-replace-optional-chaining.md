# Replace optional chaining with Option in page-graphs.ts

## Type
task

## Status
resolved

## Answer
Replaced `hasPart?.length ? { hasPart } : {}` and `relatedLinks?.length ? { relatedLink: relatedLinks } : {}` with `pipe(Option.fromNullable(x), Option.filter(Array.isReadonlyArrayNonEmpty), Option.match({...}))` conditional spreads.
