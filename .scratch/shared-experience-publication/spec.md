# Share Experience publication across HTML graphs and Discovery

Status: implemented
Date: 2026-12-16
Scope: Give overview JSON-LD and Discovery one lazy, crawl-policy-checked Experience publication pass.

## Problem

The Discovery catalog and overview Structured-data graph independently deduplicate and filter Experiences. Discovery rejects duplicate slugs before projecting content, while the graph filters crawl policy but can publish duplicate collection nodes. Keeping those decisions in two loops lets the surfaces drift and repeats address/policy work in every consumer.

## Changes

- Add a lazy Experience-domain publication iterator that yields each first accepted Experience with its resolved Page address, rejecting duplicate slugs and disallowed addresses before content projection.
- Consume that iterator from both the Discovery catalog and overview JSON-LD collection builder, preserving publication order and Employment/Portfolio partitioning.
- Extend the public page-graph parity test with a duplicate Experience to prove one canonical collection entry and no duplicate-content projection.
- Preserve localized HTML, English-only Discovery documents, canonical addresses, collection identifiers, and all response behavior.

## Verification

Run focused tests, `npm run lint`, `npm run type-check`, `npm test -- --run`, `npm run build`, and `git diff --check` before committing.
