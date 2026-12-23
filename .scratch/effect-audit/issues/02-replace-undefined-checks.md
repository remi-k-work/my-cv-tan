# Replace native undefined checks with Option in page-graphs.ts

## Type
task

## Status
resolved

## Answer
Replaced `breadcrumbId === undefined`, `mainEntity === undefined`, `primaryImageOfPage === undefined`, `startDate === undefined`, `endDate === undefined`, and `Option.isSome(repository) ? { codeRepository: repository.value } : {}` with `Option.fromNullable` / `Option.match` equivalents per ADR-0008.
