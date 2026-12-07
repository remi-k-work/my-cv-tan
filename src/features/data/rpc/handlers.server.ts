// services, features, and other libraries
import { Effect, Layer } from "effect";
import { RpcData } from "./requests";
import { requestLanguage } from "@/lib/request-language";
import { Data } from "@/features/data/services/data";
import { makeRpcHandler } from "@/services/rpc";

// The service is acquired once; each handler resolves the request language when it executes
// and passes it explicitly to the read
const RpcDataLayer = RpcData.toLayer(
  Effect.map(Data, (data) => ({
    randomPageHighlights: () => Effect.suspend(() => data.randomPageHighlights(requestLanguage())),
    experienceList: () => Effect.suspend(() => data.experienceList(requestLanguage())),
    educationList: () => Effect.suspend(() => data.educationList(requestLanguage())),
  }))
).pipe(Layer.provide(Data.layer));

export const handler = makeRpcHandler(RpcData, "/api/rpc/data", RpcDataLayer);
