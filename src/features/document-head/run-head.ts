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
import type { PageAddress } from "@/domain/page-addresses";
import type { MatchChain, PageHead, RouteHeadSpec } from "./domain/route-head";

type SelectDocumentHead = (head: DocumentHead["Service"]) => Effect.Effect<PageHead>;
type TanStackHead = { readonly meta?: AnyRouteMatch["meta"]; readonly links?: AnyRouteMatch["links"] };

// TanStack Start's head() type still exposes rendered meta props, although Router renders native script:ld+json entries
const asTanStackHead = (head: PageHead) => head as unknown as TanStackHead;
const selectHead = (select: SelectDocumentHead) => Effect.flatMap(DocumentHead, select).pipe(Effect.map(asTanStackHead));

const runHead = createIsomorphicFn()
  .server((select: SelectDocumentHead): Promise<TanStackHead> => RuntimeServer.runPromise(selectHead(select)))
  .client((select: SelectDocumentHead): Promise<TanStackHead> => RuntimeClient.runPromise(selectHead(select)));

export const runRootHead = (matches: MatchChain): Promise<TanStackHead> => runHead((head) => head.root(matches));
export const runRouteHead = <TData, TAddress extends PageAddress<string> = PageAddress<string>>(spec: RouteHeadSpec<TData, TAddress>): Promise<TanStackHead> =>
  runHead((head) => head.page(spec));
