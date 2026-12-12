# One page loader adapter

Status: implemented
Date: 2026-12-12
Scope: Replace the three repeated isomorphic page-loader wrappers with one private page-loader adapter that owns server/client branch selection. The index route passes the cancellation signal first. Request binding, fallback tracking, the pure page loaders, the `PageData` seam, tests, and published output stay unchanged.

## Problem Statement

The route-facing page loader entry repeats the same server/client wrapper three times. Each page loader is its own `createIsomorphicFn()` declaration with a `.server(...)` and a `.client(...)` branch, even though all three branches delegate to the same two bindings. Adding a page means copying the wrapper, and a reader must compare three declarations to confirm they dispatch identically.

The repetition obscures where the real seams already are. The server loader (`serverLoader`) owns request binding (`getRequest()` and `requestLanguage()`); the explicit-request server loader (`runServerPageLoader`) owns Data source construction and **Unavailable fallback** tracking; the client loader (`clientLoader`) owns the RPC source and error logging. The only repeated logic is branch selection and signal threading.

The index wrapper also takes its page argument before the optional cancellation signal. A generic adapter cannot inherit that shape: TypeScript requires a required page argument to follow the signal, not precede it. Consolidating the wrapper therefore forces one route call site to change order.

The duplication is not cosmetic. A fourth page can copy only one branch, or stop delegating to the shared server loader, without a compile error. Keeping the wrapper in three places makes the next drift invisible.

This is the only surviving candidate from the 2026-12-12 architecture review. The review rated it **Worth exploring**, not **Strong**: request binding and fallback tracking are already single-homed; the honest gap is the triplicated branch-selection wrapper.

## Solution

Add one private page-loader adapter in the page loader module, between the client loader and the route-facing exports. The adapter owns isomorphic branch selection and signal threading for every page:

- The server branch delegates to the existing server loader (`serverLoader`).
- The client branch delegates to the existing client loader (`clientLoader`).
- The page-specific reads stay in the existing pure loaders.

The three route-facing loaders become one-line bindings of their pure page loaders. The index route passes the cancellation signal first; education and contact call sites are unchanged.

The adapter is not exported. It adds no service, layer, runtime, dependency, or public type. The negotiated `SiteLanguage` is still resolved in the server loader at the ADR-0006 data entry; the **Unavailable fallback** is still tracked by the explicit-request server loader; the client RPC source and error logging stay in the client loader.

This is behavior-preserving. Page state, **Page head** output, **Canonical URL**s, **Structured-data graph**s, **Twins**, **Discovery documents**, statuses, headers, and fallback bodies stay unchanged.

## User Stories

1. As a route author, I want to declare a page loader with one line, so that adding a page does not copy the server/client wrapper.

2. As a route author, I want the adapter to accept the route's page arguments, so that route params stay outside the adapter.

3. As a route author, I want the cancellation signal separated from page arguments, so that the adapter can control the runtime without inspecting route data.

4. As a route author, I want the index route to pass its slug after the signal, so that the generic adapter needs no special case.

5. As a route author, I want the education and contact call sites to stay unchanged, so that the change is local.

6. As a route author, I want the three route-facing loader names to stay the same, so that route imports and TanStack typing do not churn.

7. As a maintainer, I want one place to choose the server or client branch, so that I can reason about dispatch without comparing three declarations.

8. As a maintainer, I want the server branch to keep delegating to the existing server loader, so that request binding stays in its ADR-0006 home.

9. As a maintainer, I want the client branch to keep delegating to the existing client loader, so that RPC source construction and error logging stay single-homed.

10. As a maintainer, I want the pure page loaders to remain pure, so that Page state logic stays testable without a runtime.

11. As a maintainer, I want the adapter to stay private, so that it does not become a second public API.

12. As a maintainer, I want the server branch's error type to stay `RequiredDataError`, so that the server cannot appear to fail with client-only RPC errors.

13. As a maintainer, I want the client branch's error type to stay `RequiredDataError | RpcClientError`, so that the **Unavailable fallback**'s trigger remains visible.

14. As a maintainer, I want the server loader to keep its name and role, so that ADR-0006 stays accurate without an amendment.

15. As a maintainer, I want the explicit-request server loader to stay unchanged, so that its request/language contract and tests remain valid.

16. As a maintainer, I want the `PageData` seam to stay unchanged, so that the three-effect data contract remains stable.

17. As a maintainer, I want no new service, layer, or injection point, so that the refactor adds no production complexity.

18. As a reviewer, I want the diff to touch only the page loader module and the index route, so that the blast radius is obvious.

19. As a reviewer, I want the type checker to prove the adapter infers each page's arguments and Page state, so that the route loader types stay precise.

20. As a reviewer, I want the production build to prove the client bundle excludes the server branch, so that the nested isomorphic factory does not leak server imports.

21. As a test author, I want the existing pure loader tests to stay unchanged, so that the Page state contract is not rewritten.

22. As a test author, I want the existing language-binding test to stay unchanged, so that the negotiated-language rule remains verified.

23. As a test author, I want the existing router fallback test to stay unchanged, so that the **Unavailable fallback** remains covered end to end.

24. As a test author, I want no test-only seam, so that tests assert behavior rather than the adapter's private wiring.

25. As a future contributor, I want the pattern visible in the three one-line exports, so that a fourth page copies the seam instead of the wrapper.

26. As a visitor, I want the index, education, and contact pages to behave exactly as before, so that the refactor is invisible.

27. As a visitor, I want cancellation to still interrupt in-flight client loads, so that navigation stays responsive.

28. As a visitor, I want unavailable data to still produce the **Unavailable fallback**, so that the site fails closed.

29. As a visitor, I want the negotiated `SiteLanguage` to still select the right datasets, so that **Negotiated HTML** stays correct.

30. As a search engine, I want the **Page head** and **Canonical URL** to stay unchanged, so that indexing is unaffected.

## Implementation Decisions

- The page loader module (`src/loaders/pages.ts`) gains a private `definePageLoader` factory, placed between the client loader and the route-facing exports. The factory is not exported.
- The factory is generic over the page argument tuple and the success value. Its `use` parameter is polymorphic over the source error, so the server branch keeps `RequiredDataError` and the client branch keeps `RequiredDataError | RpcClientError`. Type shape, from the design session:

  ```ts
  type PageLoader<Args extends readonly unknown[], A> = <E>(
    source: PageData<E>,
    ...args: Args
  ) => Effect.Effect<A, E | RequiredDataError>;
  ```

- The server branch calls the existing server loader with `(source) => use(source, ...args)` and the first argument as the signal.
- The client branch calls the existing client loader the same way.
- The three route-facing loaders become `definePageLoader(loadIndex)`, `definePageLoader(loadEducation)`, and `definePageLoader(loadContact)`.
- The index route's loader call becomes signal-first: `loaderIndex(signal, Option.fromNullishOr(params.slug))`. Education and contact keep `loaderEducation(signal)` and `loaderContact(signal)`.
- The adapter owns branch selection and signal threading only. It does not own request binding, language resolution, Data/RPC source construction, error logging, fallback tracking, or page reads.
- The server loader (`serverLoader`) remains the ADR-0006 data entry. The explicit-request server loader (`runServerPageLoader`) remains the request-explicit core. The client loader (`clientLoader`) remains the client binding. `PageData` remains the three-effect data seam.
- No new service, layer, dependency, injection point, or public type.
- One code comment above the factory states its job.
- No ADR, glossary, or conventions change.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. This change is behavior-preserving, so it adds no new seam and rewrites no behavior test.

### Seams

1. **Pure Page state seam:** the three pure page loaders against a `PageData` source. This proves the Page state, dataset requirements, and `notFound` behavior. The adapter does not change this.
2. **Explicit-request server seam:** the request-explicit server loader. This proves Data source construction, `SiteLanguage` binding, and **Unavailable fallback** tracking. The adapter does not change this.
3. **Router fallback seam:** the real router plus the fallback service. This proves the 503 outcome end to end.
4. **Type and build gates:** `tsc --noEmit` proves the factory's generic inference and the index route's argument order; the production build proves TanStack strips the server/client branch through the nested factory.

### Existing suites

- The pure loader suite stays unchanged; it is the contract for Page state.
- The explicit-request server test stays unchanged; it is the contract for language binding.
- The router fallback suite stays unchanged; it is the contract for the **Unavailable fallback**.
- The route surface suite stays unchanged; it is the contract for the route head and Page state pairing.
- No test asserts that the factory called one branch or the other. That would test the implementation, not the behavior.

Prior art: `src/loaders/__tests__/pages.test.ts`, `src/routes/__tests__/-html-unavailable-fallback.test.ts`, and `src/routes/__tests__/-surfaces.test.ts`.

### Highest seam and why no new one

The route-facing loader seam is higher, but exercising it requires simulating TanStack's request context (`getRequest()` and the GT locale). That harness is test infrastructure, not part of this dispatch refactor, and adding an injection point to production code would reintroduce the test-only seam this design rejected. If a request-context harness is later needed, design it separately.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run build`
- `npm run gt:validate` and `npm run gt:check` (no copy or translation-catalog moves)
- `git diff --check`

## Out of Scope

- Folding the server loader, client loader, or explicit-request server loader into the adapter.
- A single exported page loader with a Page type discriminator.
- A read registry or single-sourcing `PageData`; `.scratch/loader-read-surface/spec.md` already declares the read set.
- A test-only injection seam or request-context harness.
- Changes to `PageData`, the fallback service, the pure page loaders, the Document head, Discovery documents, Twins, Machine documents, or published output.
- ADR, glossary, or conventions changes.
- Revisiting the other architecture-review hot areas.
- Implementation issues; this spec is published for an agent to pick up.

## Further Notes

- Surfaced by the 2026-12-12 architecture review as the only surviving candidate, "Deepen the page-data entry." The report's title overstated the gap: request binding and fallback tracking are already single-homed. This spec narrows the change to the triplicated branch-selection wrapper.
- TypeScript forces the signal-first order for the index loader: a required page argument cannot follow an optional signal parameter. Education and contact keep their existing call shape.
- If TypeScript rejects the higher-rank generic `PageLoader`, fall back to typing `use` against `PageData<RpcClientError>` for both branches with a comment. The module shape does not change.
- The TanStack Start compiler explicitly supports `createIsomorphicFn` nested inside functions; the production build remains the authoritative check for branch elimination.
- The report's "tests cross the caller seam" benefit is withdrawn. The route-facing seam needs request context; no test-only seam is added.
- The read surface is already declared once by `.scratch/loader-read-surface/spec.md`; this spec does not reopen it.
- Page state is already Page-typed by `.scratch/one-page-state/spec.md`; this spec does not reopen it.
- The server loader remains the ADR-0006 data entry; no amendment is needed.
- Revisit if a second adapter consumer appears, or if TanStack exposes request context to loaders in a way that makes a route-facing test seam cheap.
