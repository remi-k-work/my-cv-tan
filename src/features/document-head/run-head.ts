// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";

// services, features, and other libraries
import { RuntimeClient } from "@/lib/runtime-client";
// TanStack removes the server branch and its import graph from client builds
import { RuntimeServer } from "@/lib/runtime-server";
import { DocumentHead } from "./services/document-head";

// types
import type { Effect } from "effect";
import type { AnyRouteMatch } from "@tanstack/react-router";
import type { MatchChain, PageHead, RouteHeadSpec } from "./domain/route-head";

type UseDocumentHead = (head: DocumentHead["Service"]) => Effect.Effect<PageHead>;
type TanStackHead = { readonly meta?: AnyRouteMatch["meta"]; readonly links?: AnyRouteMatch["links"] };

// TanStack Start's head() type still exposes rendered meta props, although Router renders native script:ld+json entries
const asTanStackHead = (head: PageHead) => head as unknown as TanStackHead;

const runHead = createIsomorphicFn()
  .server((use: UseDocumentHead): Promise<TanStackHead> => RuntimeServer.runPromise(DocumentHead.use(use)).then(asTanStackHead))
  .client((use: UseDocumentHead): Promise<TanStackHead> => RuntimeClient.runPromise(DocumentHead.use(use)).then(asTanStackHead));

export const runRootHead = (matches: MatchChain): Promise<TanStackHead> => runHead((head) => head.root(matches));
export const runRouteHead = <TData>(spec: RouteHeadSpec<TData>): Promise<TanStackHead> => runHead((head) => head.page(spec));
