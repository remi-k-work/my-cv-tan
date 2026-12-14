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
import type { RouteHeadInput } from "./services/localized-heads";
import type { MatchChain, RouteMatchState } from "./domain/route-matches";
import type { PageContent } from "./domain/page-content";
import type { PageHead } from "./domain/page-head";

type TanStackHead = { readonly meta?: AnyRouteMatch["meta"]; readonly links?: AnyRouteMatch["links"] };
type MatchedRouteHeadInput<Content extends PageContent> = Omit<RouteHeadInput<Content>, "state"> & { readonly matches: MatchChain };

const runIsomorphic = createIsomorphicFn()
  .server((effect: Effect.Effect<unknown, never, DocumentHead>): Promise<unknown> => RuntimeServer.runPromise(effect))
  .client((effect: Effect.Effect<unknown, never, DocumentHead>): Promise<unknown> => RuntimeClient.runPromise(effect));

const runDocumentHead = <A>(effect: Effect.Effect<A, never, DocumentHead>): Promise<A> => runIsomorphic(effect) as Promise<A>;

// TanStack Start's head() type still exposes rendered meta props, although Router renders native script:ld+json entries
const runTanStackHead = (effect: Effect.Effect<PageHead, never, DocumentHead>): Promise<TanStackHead> => runDocumentHead(effect) as Promise<TanStackHead>;

export const runRouteMatchState = (matches: MatchChain): Promise<RouteMatchState> => runDocumentHead(Effect.map(DocumentHead, (head) => head.state(matches)));

export const runRootHead = (matches: MatchChain): Promise<TanStackHead> =>
  runTanStackHead(Effect.flatMap(DocumentHead, (head) => head.root(head.state(matches))));

// Routes supply their loaded content and address separately; this seam preserves their type pairing
export const runRouteHead = <Content extends PageContent>(input: MatchedRouteHeadInput<Content>): Promise<TanStackHead> =>
  runTanStackHead(Effect.flatMap(DocumentHead, (head) => head.page({ page: input.page, address: input.address, state: head.state(input.matches) })));
