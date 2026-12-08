// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Captcha } from "@/features/captcha/services/captcha";
import { RpcCaptcha } from "../requests";
import { makeRpcCaptchaHandler } from "../handlers.server";

// constants
import { CAPTCHA_COOKIE_NAME } from "@/features/captcha/domain/constants";

const SECRETS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "test-session-secret" }));
const CAPTCHA = Captcha.layer.pipe(Layer.provide(SECRETS));

const captchaFromSvg = (svg: string) => Array.from(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g), (match) => match[1]).join("");

it.effect("isCaptchaValid verifies the captchaInput against the request cookie", () =>
  Effect.gen(function* () {
    const webHandler = makeRpcCaptchaHandler(CAPTCHA);

    try {
      const { issue } = yield* Captcha;
      const { svg, sealed } = yield* issue;
      const answer = captchaFromSvg(svg);

      const clientLayer = (cookie?: string) => {
        const fetchStub: typeof globalThis.fetch = (input, init) => {
          const request = input instanceof Request ? input : new Request(input, init);
          const headers = new Headers(request.headers);
          if (cookie !== undefined) headers.set("cookie", cookie);
          return Promise.resolve(webHandler.handler(new Request(request, { headers })));
        };

        return RpcClient.layerProtocolHttp({ url: "https://www.remiforge.dev/api/rpc/captcha" }).pipe(
          Layer.provide([FetchHttpClient.layer, RpcSerialization.layerSchemaBinary()]),
          Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetchStub))
        );
      };

      const valid = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: answer })).pipe(
          Effect.provide(clientLayer(`${CAPTCHA_COOKIE_NAME}=${sealed}`))
        )
      );
      const wrong = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: "WRONG1" })).pipe(
          Effect.provide(clientLayer(`${CAPTCHA_COOKIE_NAME}=${sealed}`))
        )
      );
      const missingCookie = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: answer })).pipe(Effect.provide(clientLayer()))
      );

      assert.isTrue(valid);
      assert.isFalse(wrong);
      assert.isFalse(missingCookie);
    } finally {
      yield* Effect.promise(() => webHandler.dispose());
    }
  }).pipe(Effect.provide(CAPTCHA))
);
