// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Captcha } from "@/features/captcha/services/captcha";
import { RpcCaptcha } from "../requests";
import { makeRpcCaptchaHandler } from "../handlers.server";

const SECRETS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "test-session-secret" }));
const CAPTCHA = Captcha.layer.pipe(Layer.provide(SECRETS));

const captchaFromSvg = (svg: string) => Array.from(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g), (match) => match[1]).join("");

it.effect("isCaptchaValid verifies the captchaInput against the request cookie", () =>
  Effect.scoped(
    Effect.gen(function* () {
      const webHandler = yield* Effect.acquireRelease(
        Effect.sync(() => makeRpcCaptchaHandler(CAPTCHA)),
        (handler) => Effect.promise(() => handler.dispose())
      );

      const { issue } = yield* Captcha;
      const { svg, cookie } = yield* issue();
      const answer = captchaFromSvg(svg);
      const cookiePair = `${cookie.name}=${cookie.value}`;

      const clientLayer = (cookieHeader?: string) => {
        const fetchStub: typeof globalThis.fetch = (input, init) => {
          const request = input instanceof Request ? input : new Request(input, init);
          const headers = new Headers(request.headers);
          if (cookieHeader !== undefined) headers.set("cookie", cookieHeader);
          return Promise.resolve(webHandler.handler(new Request(request, { headers })));
        };

        return RpcClient.layerProtocolHttp({ url: "https://www.remiforge.dev/api/rpc/captcha" }).pipe(
          Layer.provide([FetchHttpClient.layer, RpcSerialization.layerSchemaBinary()]),
          Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetchStub))
        );
      };

      const valid = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: answer })).pipe(Effect.provide(clientLayer(cookiePair)))
      );
      const wrong = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: "WRONG1" })).pipe(Effect.provide(clientLayer(cookiePair)))
      );
      const missingCookie = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: answer })).pipe(Effect.provide(clientLayer()))
      );

      assert.isTrue(valid);
      assert.isFalse(wrong);
      assert.isFalse(missingCookie);
    })
  ).pipe(Effect.provide(CAPTCHA))
);
