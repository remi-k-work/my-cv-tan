// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "@/lib/runtime-server";
import { DocumentHead } from "./services/document-head";

// types
import type { MatchChain, PageHead, RouteHeadSpec } from "./domain/models";

export const runServerRootHead = (matches: MatchChain): Promise<PageHead> =>
  RuntimeServer.runPromise(Effect.flatMap(DocumentHead, (head) => head.root(matches)));

export const runServerRouteHead = <TData>(spec: RouteHeadSpec<TData>): Promise<PageHead> =>
  RuntimeServer.runPromise(Effect.flatMap(DocumentHead, (head) => head.route(spec)));
