// services, features, and other libraries
import { Effect, Layer, Struct } from "effect";
import { RpcData } from "./requests";
import { requestLanguage } from "@/lib/request-language";
import { Data } from "@/features/data/services/data";
import { makeRpcHandler } from "@/services/rpc";

// types
import type { Option } from "effect";
import type { SiteLanguage } from "@/domain/language";
import type { PageReadKey, PageReads } from "@/features/data/domain/page-reads";

type RpcDataHandlers = {
  readonly [K in PageReadKey]: () => Effect.Effect<Option.Option<PageReads[K]>>;
};

interface PageReaderToHandler extends Struct.Lambda {
  <A>(self: (language: SiteLanguage) => A): () => A;
  readonly "~lambda.out": () => this["~lambda.in"] extends (language: SiteLanguage) => infer A ? A : never;
}

const toHandler = Struct.lambda<PageReaderToHandler>((read) => () => read(requestLanguage()));

const deriveHandlers = (data: Data["Service"]): RpcDataHandlers => Struct.map(data, toHandler);

export const makeRpcDataHandler = <E>(dataLayer: Layer.Layer<Data, E>) =>
  makeRpcHandler(RpcData, "/api/rpc/data", RpcData.toLayer(Effect.map(Data, deriveHandlers)).pipe(Layer.provide(dataLayer)));

// The service is acquired once; each handler resolves the request language when it executes and passes it explicitly to the read
export const handler = makeRpcDataHandler(Data.layer);
