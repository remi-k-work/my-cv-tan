# 03 — Effect ceremony

Type: task
Status: resolved
Phase: 3

## Task

Remove the Effect machinery that is composing nothing, and the parallel pipeline
shape in the discovery service. ADR-0004 records the resulting boundary.

## Simplify

In `document-head/domain/route-head.ts`, per Q9 (Effect where a value is *composed*;
plain TypeScript for a lookup or fallback):

1. **`headLanguage`** — a five-stage `pipe(Array.head → Option.flatMap → Option.map →
   Option.getOrElse)` that reads one optional field with an English fallback. Collapse
   to a plain read of the root match's loader data with the same fallback. The root
   match's `loaderData` is decoded today by a `Schema.Struct`; keep the decode, but
   stop routing it through `Option` when the fallback is one `??` away.
2. **`isIndexableMatchChain`** — `Array.every` / `Array.drop` over `matches` where
   native `every` / `slice` read the same. Keep `isNotFoundMatch` shared with
   `root-head.ts`.
3. **`routeHead`'s tail** — `Option.fromNullishOr → Option.filter → Option.map →
   Option.getOrElse` guarding one branch per state. Replace with an explicit
   `if (!hasNotFound(...)) { if (!isIndexableMatchChain(...) || loaderData == null)
   return unavailableHead(...); return build(...) }`, preserving the exact precedence
   and the root-owns-404 rule.

Do **not** touch the genuine compositions: the `Option`/`Array` algebra in
`markdown/domain/format.ts`, the `HashMap` merge in `jsonld/domain/serialize.ts`, and
the `Array.match` non-empty branches in the builders.

Also collapse **`documentName`** in `markdown/services/request.ts` (see issue 02).

## Discovery service

In `discovery/services/documents.ts`, `sitemap` and `llms` are the same four-step
chain — read, map the builder, recover with the document's own envelope, attach a
span — differing only in their arguments. Extract one **module-private** helper so a
third discovery document is a one-line registration:

```ts
const catalogueDocument = <T>(options: {
  readonly build: (experiences: ExperienceList) => T,
  readonly respond: (value: T) => Response,
  readonly unavailable: Response,
  readonly logPrefix: string,
  readonly span: string,
}) => …
```

Keep it unexported. Do not change the recovery behaviour: each document still
re-reads the dataset per request and recovers independently (see spec §3 — there is
no shared read to hoist).

## Acceptance

- `npm test`, `npm run type-check`, `npm run lint` green.
- `route-head.test.ts` still passes unmodified at this phase, including the
  `routeHead and headRobots publish the same directive for every match-chain state`
  case.

## Comments