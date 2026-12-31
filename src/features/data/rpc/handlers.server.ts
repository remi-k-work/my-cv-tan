// services, features, and other libraries
import { Effect, Layer, Record } from "effect";
import type { Option } from "effect";
import { RpcData } from "./requests";
import { requestLanguage } from "@/lib/request-language";
import { Data } from "@/features/data/services/data";
import { makeRpcHandler } from "@/services/rpc";
import { PAGE_READ_SCHEMAS } from "@/features/data/domain/page-reads";
import type { PageReads } from "@/features/data/domain/page-reads";

type PageReadKey = keyof typeof PAGE_READ_SCHEMAS;

type RpcDataHandlers = {
  readonly [K in PageReadKey]: () => Effect.Effect<Option.Option<PageReads[K]>>;
};

const readHandler =
  <K extends PageReadKey>(data: Data["Service"], read: K) =>
  () =>
    Effect.suspend(() => data[read](requestLanguage()));

const deriveHandlers = (data: Data["Service"]): RpcDataHandlers =>
  Object.fromEntries(Record.keys(PAGE_READ_SCHEMAS).map((read) => [read, readHandler(data, read)])) as unknown as RpcDataHandlers;

export const makeRpcDataHandler = <E>(dataLayer: Layer.Layer<Data, E>) =>
  makeRpcHandler(RpcData, "/api/rpc/data", RpcData.toLayer(Effect.map(Data, deriveHandlers)).pipe(Layer.provide(dataLayer)));

// The service is acquired once; each handler resolves the request language when it executes and passes it explicitly to the read
export const handler = makeRpcDataHandler(Data.layer);
