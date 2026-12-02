// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeClient } from "@/lib/runtime-client";
import { DocumentHead } from "./services/document-head";
import { runServerRootHead, runServerRouteHead } from "./run-head.server";

// types
import type { MatchChain, PageHead, RouteHeadSpec } from "./domain/models";

export const runRootHead = createIsomorphicFn()
  .server((matches: MatchChain): Promise<PageHead> => runServerRootHead(matches))
  .client((matches: MatchChain): Promise<PageHead> => RuntimeClient.runPromise(Effect.flatMap(DocumentHead, (head) => head.root(matches))));

const runRouteHeadImpl = createIsomorphicFn()
  .server((spec: RouteHeadSpec<unknown>): Promise<PageHead> => runServerRouteHead(spec))
  .client((spec: RouteHeadSpec<unknown>): Promise<PageHead> => RuntimeClient.runPromise(Effect.flatMap(DocumentHead, (head) => head.route(spec))));

export const runRouteHead = <TData>(spec: RouteHeadSpec<TData>): Promise<PageHead> => runRouteHeadImpl(spec as RouteHeadSpec<unknown>);
