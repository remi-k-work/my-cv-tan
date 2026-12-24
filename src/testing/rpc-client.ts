// services, features, and other libraries
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";

// types
import type { Cookies } from "effect/http";

// Drives a real RPC client against an in-process web handler instead of a network server, so handler
// tests exercise the HTTP protocol and schema-binary serialization end to end. An issued captcha
// cookie rides along as the request's cookie header, which is how the captcha gate sees it.
export const rpcClientLayer = (url: string, webHandler: { readonly handler: (request: Request) => Promise<Response> }, cookie?: Cookies.Cookie) => {
  const fetchStub: typeof globalThis.fetch = (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const headers = new Headers(request.headers);
    if (cookie !== undefined) headers.set("cookie", `${cookie.name}=${cookie.value}`);
    return Promise.resolve(webHandler.handler(new Request(request, { headers })));
  };

  return RpcClient.layerProtocolHttp({ url }).pipe(
    Layer.provide([FetchHttpClient.layer, RpcSerialization.layerSchemaBinary()]),
    Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetchStub))
  );
};
