// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeClient } from "@/lib/runtime-client";
// TanStack removes the server branch and its import graph from client builds
import { RuntimeServer } from "@/lib/runtime-server";
import { DocumentHead } from "./services/document-head";
import { routeMatchState } from "./domain/route-matches";

// types
import type { AnyRouteMatch } from "@tanstack/react-router";
import type { RouteHeadInput } from "./services/localized-heads";
import type { MatchChain } from "./domain/route-matches";
import type { PageContent } from "./domain/page-content";
import type { PageHead } from "./domain/page-head";

type TanStackHead = { readonly meta?: AnyRouteMatch["meta"]; readonly links?: AnyRouteMatch["links"] };
type HeadEffect = Effect.Effect<PageHead, never, DocumentHead>;
type MatchedRouteHeadInput<Content extends PageContent> = Omit<RouteHeadInput<Content>, "state"> & { readonly matches: MatchChain };

// TanStack Start's head() type still exposes rendered meta props, although Router renders native script:ld+json entries
const asTanStackHead = (head: PageHead) => head as unknown as TanStackHead;

const runHead = createIsomorphicFn()
  .server((effect: HeadEffect): Promise<PageHead> => RuntimeServer.runPromise(effect))
  .client((effect: HeadEffect): Promise<PageHead> => RuntimeClient.runPromise(effect));

export const runRootHead = (matches: MatchChain): Promise<TanStackHead> =>
  runHead(Effect.flatMap(DocumentHead, (head) => head.root(routeMatchState(matches)))).then(asTanStackHead);

// Routes supply their loaded content and address separately; this seam preserves their type pairing
export const runRouteHead = <Content extends PageContent>(input: MatchedRouteHeadInput<Content>): Promise<TanStackHead> =>
  runHead(Effect.flatMap(DocumentHead, (head) => head.page({ page: input.page, address: input.address, state: routeMatchState(input.matches) }))).then(
    asTanStackHead
  );
