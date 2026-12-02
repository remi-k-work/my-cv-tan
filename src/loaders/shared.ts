// services, features, and other libraries
import { Effect } from "effect";
import { RpcClientError } from "effect/rpc";
import { RuntimeClient } from "@/lib/runtime-client";
import { RpcDataClient } from "@/features/data/rpc/client";

// types
import type { PageData } from "./pages";

// Runs a client loader against the data RPC client, logging failures before rejecting
export const clientLoader = <A, E>(use: (source: PageData<RpcClientError.RpcClientError>) => Effect.Effect<A, E>, signal?: AbortSignal) =>
  RuntimeClient.runPromise(
    Effect.flatMap(RpcDataClient, (client) =>
      use({
        randomPageHighlights: client.randomPageHighlights(),
        experienceList: client.experienceList(),
        educationList: client.educationList(),
      })
    ).pipe(Effect.tapError(Effect.logError)),
    { signal }
  );
