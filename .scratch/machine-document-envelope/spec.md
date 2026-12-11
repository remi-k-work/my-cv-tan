# Make the Machine document envelope total over its kinds

Status: implemented
Date: 2026-12-11
Scope: Tighten the shared Machine document vocabulary so a document kind carries only the outcomes it can produce, and derive the response envelope from that one type. Published headers, statuses, bodies, links, and locations are unchanged.

## Problem Statement

`MachineDocument` is the one vocabulary every Machine **Surface** shares: the **Twins** and the **Discovery documents** (`robots.txt`, `sitemap.xml`, **AI index**). Its current union admits kind/outcome combinations no Surface can produce:

- `robots.txt` reads no data, so it is built solely as an `ok` document; the union still allows `{ kind: "robots", outcome: "unavailable" }`.
- Only a **Twin** resolves a slug from the request, so only a Twin can be `notFound`; the union still allows `{ kind: "aiIndex" | "robots" | "sitemap", outcome: "notFound" }`.

`recoverUnavailableDocument` re-narrows the loose union at its call site with `MachineDocument & { outcome: "unavailable"; contentLocation: string }`, and `machineDocumentLinks` encodes the AI-index / served-Twin / other relationship as two nested conditionals. The published behavior is correct; the type advertises outcomes and a recovery shape the code never reaches.

## Solution

Split the union into the three states a Machine document actually has, so each kind carries only its real outcomes:

- A served document: a **Twin** (with its canonical page) or a **Discovery document**; body and location required.
- The **Unavailable fallback** this repo shares across Twins, `sitemap.xml`, and **AI index**; body and location required.
- The **Not-found fallback**, which only a **Twin** can reach; the location is optional, because a request whose URL is not a Twin route names no location.

`recoverUnavailableDocument` takes the extracted Unavailable arm as its fallback, and the link/robots policy reads the state instead of re-narrowing a loose union.

This is behavior-preserving. Published statuses, `Content-Type`, `Content-Language`, `Cache-Control`, `X-Robots-Tag`, `Retry-After`, `Content-Location`, `Link` headers, and bodies remain byte-for-byte the same.

## Implementation Decisions

- `src/lib/http/machine-documents.ts`: replace the single loose union with `ServedTwin`, `ServedDiscoveryDocument`, `UnavailableDocument`, and `NotFoundDocument`; export `MachineDocument` and `UnavailableDocument`, keep the served and not-found arms private.
- `machineDocumentLinks`: `aiIndex` still advertises nothing; a served Twin advertises its canonical before the AI index; every other state advertises only the AI index. Same serialization as before.
- `machineDocumentOutcomeHeaders`: the Unavailable and Not-found states keep their header sets; the served state keeps the Twin-vs-Discovery `X-Robots-Tag` distinction.
- `CONTENT_TYPES` is typed as `Record<MachineDocument["kind"], string>`, so a new kind cannot be added without its content type.
- No new module, registry, service, Layer, or runtime dependency. ADR-0005's family split is unchanged.
- No ADR and no glossary term: this is a local, reversible type refinement behind the existing `MachineDocument` vocabulary.

## Testing Decisions

- The `machine-documents.test.ts` envelope table already crosses every state; its Twin Unavailable case now names the location it always carries in production, so the required-location invariant is exercised.
- Add `machine-documents.types.ts`, a compile-time fixture in the same convention as `page-head.types.ts`: it rejects `robots`/`unavailable`, `aiIndex`/`notFound`, and a served Twin without a canonical with `@ts-expect-error`. Removing the tightening turns those directives into unused-directive errors, so `npm run type-check` fails.

## Verification

`npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`, `npm run gt:check`, and `git diff --check`.
