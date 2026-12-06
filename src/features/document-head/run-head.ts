// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";

// services, features, and other libraries
import { RuntimeClient } from "@/lib/runtime-client";
// TanStack removes the server branch and its import graph from client builds
import { RuntimeServer } from "@/lib/runtime-server";
import { DocumentHead } from "./services/document-head";

// types
import type { Effect } from "effect";
import type { MatchChain, PageHead, RouteHeadSpec } from "./domain/models";

type UseDocumentHead = (head: DocumentHead["Service"]) => Effect.Effect<PageHead>;

const runHead = createIsomorphicFn()
  .server((use: UseDocumentHead): Promise<PageHead> => RuntimeServer.runPromise(DocumentHead.use(use)))
  .client((use: UseDocumentHead): Promise<PageHead> => RuntimeClient.runPromise(DocumentHead.use(use)));

export const runRootHead = (matches: MatchChain): Promise<PageHead> => runHead((head) => head.root(matches));
export const runRouteHead = <TData>(spec: RouteHeadSpec<TData>): Promise<PageHead> => runHead((head) => head.page(spec));
