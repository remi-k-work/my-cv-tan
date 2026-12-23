// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeClient } from "@/lib/runtime-client";
// TanStack removes the server branch and its import graph from client builds
import { RuntimeServer } from "@/lib/runtime-server";
import { DocumentHead } from "./services/document-head";

// types
import type { AnyRouteMatch } from "@tanstack/react-router";
import type { MatchChain, RouteMatchState } from "./domain/route-matches";
import type { DocumentHeadInput, PageContent } from "./domain/page-content";
import type { PageHead } from "./domain/page-head";

type TanStackHead = { readonly meta?: AnyRouteMatch["meta"]; readonly links?: AnyRouteMatch["links"] };

// TanStack erases generic call signatures at this framework boundary; both runtime branches preserve the Effect's success type
const runDocumentHead = createIsomorphicFn()
  .server(<A>(effect: Effect.Effect<A, never, DocumentHead>): Promise<A> => RuntimeServer.runPromise(effect))
  .client(<A>(effect: Effect.Effect<A, never, DocumentHead>): Promise<A> => RuntimeClient.runPromise(effect)) as <A>(
  effect: Effect.Effect<A, never, DocumentHead>
) => Promise<A>;

export const runRouteMatchState = (matches: MatchChain): Promise<RouteMatchState> =>
  runDocumentHead(
    Effect.gen(function* () {
      const head = yield* DocumentHead;
      return yield* head.state(matches);
    })
  );

// TanStack Start's head() type still exposes rendered meta props, although Router renders native script:ld+json entries
const runHead = (project: (head: DocumentHead["Service"]) => Effect.Effect<PageHead>): Promise<TanStackHead> =>
  runDocumentHead(
    Effect.gen(function* () {
      const head = yield* DocumentHead;
      return yield* project(head);
    })
  ) as Promise<TanStackHead>;

export const runRootHead = (matches: MatchChain): Promise<TanStackHead> => runHead((head) => head.root(matches));

// Routes supply their loaded content and address separately; this seam preserves their type pairing
export const runRouteHead = <Content extends PageContent>(input: DocumentHeadInput<Content>): Promise<TanStackHead> => runHead((head) => head.page(input));
