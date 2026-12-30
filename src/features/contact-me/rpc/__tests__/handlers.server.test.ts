import { assert, it } from "@effect/vitest";
import { Array, Cause, Effect, Exit, Layer, Result } from "effect";
import { RpcClient } from "effect/rpc";
import { Captcha } from "@/features/captcha/services/captcha";
import { Send } from "@/features/contact-me/services/send";
import { RpcContactMe } from "../requests";
import { makeRpcContactMeHandler } from "../handlers.server";
import { captchaFromSvg, captchaTestLayer } from "@/testing/captcha";
import { rpcClientLayer } from "@/testing/rpc-client";
import type { SendParams } from "@/features/contact-me/domain/models";

const RPC_URL = "https://www.remiforge.dev/api/rpc/contact-me";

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
        Effect.sync(() => makeRpcContactMeHandler(Layer.mergeAll(captchaTestLayer, sendStub))),
        (handler) => Effect.promise(() => handler.dispose())
      );

      const { issue } = yield* Captcha;
      const { svg, cookie } = yield* issue();
      const answer = captchaFromSvg(svg);

      const rejected = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcContactMe), (client) => Effect.exit(client.contactForm(payload("WRONG1")))).pipe(
          Effect.provide(rpcClientLayer(RPC_URL, webHandler, cookie))
        )
      );

      assert.isTrue(Exit.isFailure(rejected));
      if (Exit.isFailure(rejected)) {
        const error = Cause.findError(rejected.cause);
        assert.isTrue(Result.isSuccess(error) && error.success._tag === "CaptchaError");
      }
      assert.strictEqual(Array.length(sent), 0);

      yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcContactMe), (client) => client.contactForm(payload(answer))).pipe(
          Effect.provide(rpcClientLayer(RPC_URL, webHandler, cookie))
        )
      );

      assert.deepStrictEqual(sent, [
        { name: "Remi", email: "remi@example.dev", subject: "Project inquiry", message: "Hello there, I would like to discuss a project." },
      ]);
    })
  ).pipe(Effect.provide(captchaTestLayer))
);
