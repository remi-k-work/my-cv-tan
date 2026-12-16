# Make Experience page references explicit at projection boundaries

Status: implemented
Date: 2026-12-16
Scope: Simplify Experience page composition and remove duplicate projection tests without changing published output.

## Problem

Complete Experience projections and listings accept either a Page address or an already resolved Experience page reference. Both repeat a structural `title` check and default to rebuilding the address, even though production callers already own the route or catalog address. The wider API obscures which surface owns localized title projection and makes reuse depend on the shape of `PageAddress` remaining unchanged.

Several tests repeat the same publication and cache assertions at multiple layers, while the Twin address round-trip corpus includes many variations of the same codec behavior.

## Changes

- Require an explicit Page address when constructing an Experience page reference.
- Make complete projections and listings consume an Experience page reference directly; listings no longer need a Localizer merely to rebuild a title they already have.
- Resolve a route-owned address once in Page head. Keep standalone Experience Twin construction convenient by resolving its omitted reference in the Twin builder, the only boundary that needs that default.
- Keep metadata composition private to the page-projection module, remove the unused named complete-projection interface, and test graphs through the real projection rather than manually reconstructing one.
- Preserve crawl-policy filtering, address ownership, localization, metadata, Markdown, and all published bytes.
- Collapse duplicate test setup and redundant cache/publication assertions while retaining request-boundary hostile input coverage and cross-surface identity checks.

## Verification

Run focused Experience, Twin, Discovery, and cross-surface tests, then lint, typecheck, the complete test suite, build, and `git diff --check` before committing.
