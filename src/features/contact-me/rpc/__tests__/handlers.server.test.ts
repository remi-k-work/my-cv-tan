import { assert, it } from "@effect/vitest";
import { Cause, ConfigProvider, Effect, Exit, Layer, Result } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Captcha } from "@/features/captcha/services/captcha";
import { Send } from "@/features/contact-me/services/send";
import { RpcContactMe } from "../requests";
import { makeRpcContactMeHandler } from "../handlers.server";
import type { SendParams } from "@/features/contact-me/domain/models";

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
  Effect.scoped(
    Effect.gen(function* () {
      const sent: Array<SendParams> = [];
      const sendStub = Layer.succeed(Send, {
        send: (params) =>
          Effect.sync(() => {
            sent.push(params);
          }),
      });
      const webHandler = yield* Effect.acquireRelease(
        Effect.sync(() => makeRpcContactMeHandler(Layer.mergeAll(CAPTCHA, sendStub))),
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

        return RpcClient.layerProtocolHttp({ url: "https://www.remiforge.dev/api/rpc/contact-me" }).pipe(
          Layer.provide([FetchHttpClient.layer, RpcSerialization.layerSchemaBinary()]),
          Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetchStub))
        );
      };

      const rejected = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcContactMe), (client) => Effect.exit(client.contactForm(payload("WRONG1")))).pipe(
          Effect.provide(clientLayer(cookiePair))
        )
      );

      assert.isTrue(Exit.isFailure(rejected));
      if (Exit.isFailure(rejected)) {
        const error = Cause.findError(rejected.cause);
        assert.isTrue(Result.isSuccess(error) && error.success._tag === "CaptchaError");
      }
      assert.strictEqual(sent.length, 0);

      yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcContactMe), (client) => client.contactForm(payload(answer))).pipe(Effect.provide(clientLayer(cookiePair)))
      );

      assert.deepStrictEqual(sent, [
        { name: "Remi", email: "remi@example.dev", subject: "Project inquiry", message: "Hello there, I would like to discuss a project." },
      ]);
    })
  ).pipe(Effect.provide(CAPTCHA))
);
