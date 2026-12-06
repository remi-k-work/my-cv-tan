// services, features, and other libraries
import { Effect, Layer } from "effect";
import { RpcData } from "./requests";
import { Data } from "@/features/data/services/data";
import { makeRpcHandler } from "@/services/rpc";

// Every read resolves its language from the request when executed (see Data),
// so the service is acquired once and each handler exposes the corresponding Effect
const RpcDataLayer = RpcData.toLayer(
  Effect.map(Data, (data) => ({
    randomPageHighlights: () => data.randomPageHighlights,
    experienceList: () => data.experienceList,
    educationList: () => data.educationList,
  }))
).pipe(Layer.provide(Data.layer));

export const handler = makeRpcHandler(RpcData, "/api/rpc/data", RpcDataLayer);
