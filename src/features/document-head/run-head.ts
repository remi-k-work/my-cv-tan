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
import type { RouteHeadSpec } from "./domain/route-head";
import type { MatchChain } from "./domain/route-matches";
import type { PageAddressFor, PageContent, PageHeadInput } from "./domain/page-content";
import type { PageHead } from "./domain/page-head";

type TanStackHead = { readonly meta?: AnyRouteMatch["meta"]; readonly links?: AnyRouteMatch["links"] };
type HeadEffect = Effect.Effect<PageHead, never, DocumentHead>;

// TanStack Start's head() type still exposes rendered meta props, although Router renders native script:ld+json entries
const asTanStackHead = Effect.map((head: PageHead) => head as unknown as TanStackHead);

const runHead = createIsomorphicFn()
  .server((effect: HeadEffect): Promise<TanStackHead> => RuntimeServer.runPromise(effect.pipe(asTanStackHead)))
  .client((effect: HeadEffect): Promise<TanStackHead> => RuntimeClient.runPromise(effect.pipe(asTanStackHead)));

export const runRootHead = (matches: MatchChain): Promise<TanStackHead> => runHead(Effect.flatMap(DocumentHead, (head) => head.root(matches)));

// Routes supply their loaded content and address separately; this seam preserves their type pairing and owns fallback composition
export const runRouteHead = <Content extends PageContent>({
  page,
  address,
  matches,
}: {
  readonly page: Content | null | undefined;
  readonly address: PageAddressFor<Content>;
  readonly matches: MatchChain;
}): Promise<TanStackHead> => {
  const spec: RouteHeadSpec = page === null || page === undefined ? { page, address, matches } : { page: { ...page, address } as PageHeadInput, matches };

  return runHead(Effect.flatMap(DocumentHead, (head) => head.page(spec)));
};
