// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { Cause, ConfigProvider, Effect, Exit, Layer, Result } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Captcha } from "@/features/captcha/services/captcha";
import { Send } from "@/features/contact-me/services/send";
import { RpcContactMe } from "../requests";
import { makeRpcContactMeHandler } from "../handlers.server";

// constants
import { CAPTCHA_COOKIE_NAME } from "@/features/captcha/domain/constants";

const SECRETS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "test-session-secret" }));
const CAPTCHA = Captcha.layer.pipe(Layer.provide(SECRETS));

const captchaFromSvg = (svg: string) => Array.from(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g), (match) => match[1]).join("");

const payload = (captchaInput: string) => ({
  name: "Remi",
  email: "remi@example.dev",
  subject: "Project inquiry",
  message: "Hello there, I would like to discuss a project.",
  captchaInput,
});

it.effect("contactForm rejects invalid captcha with CaptchaError before calling Send, and delivers when valid", () =>
  Effect.gen(function* () {
    const sent: Array<readonly [string, string, string, string]> = [];
    const sendStub = Layer.succeed(Send, {
      send: (name, email, subject, message) =>
        Effect.sync(() => {
          sent.push([name, email, subject, message]);
        }),
    });
    const webHandler = makeRpcContactMeHandler(Layer.mergeAll(CAPTCHA, sendStub));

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

        return RpcClient.layerProtocolHttp({ url: "https://www.remiforge.dev/api/rpc/contact-me" }).pipe(
          Layer.provide([FetchHttpClient.layer, RpcSerialization.layerSchemaBinary()]),
          Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetchStub))
        );
      };

      const rejected = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcContactMe), (client) => Effect.exit(client.contactForm(payload("WRONG1")))).pipe(
          Effect.provide(clientLayer(`${CAPTCHA_COOKIE_NAME}=${sealed}`))
        )
      );

      assert.isTrue(Exit.isFailure(rejected));
      if (Exit.isFailure(rejected)) {
        const error = Cause.findError(rejected.cause);
        assert.isTrue(Result.isSuccess(error) && error.success._tag === "CaptchaError");
      }
      assert.strictEqual(sent.length, 0);

      yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcContactMe), (client) => client.contactForm(payload(answer))).pipe(
          Effect.provide(clientLayer(`${CAPTCHA_COOKIE_NAME}=${sealed}`))
        )
      );

      assert.deepStrictEqual(sent, [["Remi", "remi@example.dev", "Project inquiry", "Hello there, I would like to discuss a project."]]);
    } finally {
      yield* Effect.promise(() => webHandler.dispose());
    }
  }).pipe(Effect.provide(CAPTCHA))
);
