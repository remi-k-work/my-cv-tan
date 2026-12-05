// services, features, and other libraries
import { RuntimeServer } from "@/lib/runtime-server";
import { DocumentHead } from "./services/document-head";

// types
import type { MatchChain, PageHead, RouteHeadSpec } from "./domain/models";

export const runServerRootHead = (matches: MatchChain): Promise<PageHead> => RuntimeServer.runPromise(DocumentHead["use"]((head) => head.root(matches)));

export const runServerRouteHead = <TData>(spec: RouteHeadSpec<TData>): Promise<PageHead> =>
  RuntimeServer.runPromise(DocumentHead["use"]((head) => head.page(spec)));
