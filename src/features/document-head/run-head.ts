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
import type { MatchChain, PageHead, RouteHeadSpec } from "./domain/models";

type UseDocumentHead = (head: DocumentHead["Service"]) => Effect.Effect<PageHead>;
type TanStackHead = { readonly meta?: AnyRouteMatch["meta"]; readonly links?: AnyRouteMatch["links"] };

const runHead = createIsomorphicFn()
  .server((use: UseDocumentHead): Promise<PageHead> => RuntimeServer.runPromise(DocumentHead.use(use)))
  .client((use: UseDocumentHead): Promise<PageHead> => RuntimeClient.runPromise(DocumentHead.use(use)));

// TanStack renders script:ld+json but its public head() type currently exposes only rendered meta props
const asTanStackHead = (head: PageHead) => head as unknown as TanStackHead;

export const runRootHead = (matches: MatchChain): Promise<TanStackHead> => runHead((head) => head.root(matches)).then(asTanStackHead);
export const runRouteHead = <TData>(spec: RouteHeadSpec<TData>): Promise<TanStackHead> => runHead((head) => head.page(spec)).then(asTanStackHead);
