// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { RpcClient } from "effect/rpc";
import { Captcha } from "@/features/captcha/services/captcha";
import { RpcCaptcha } from "../requests";
import { makeRpcCaptchaHandler } from "../handlers.server";
import { captchaFromSvg, captchaTestLayer } from "@/testing/captcha";
import { rpcClientLayer } from "@/testing/rpc-client";

// constants
const RPC_URL = "https://www.remiforge.dev/api/rpc/captcha";

it.effect("isCaptchaValid verifies the captchaInput against the request cookie", () =>
  Effect.scoped(
    Effect.gen(function* () {
      const webHandler = yield* Effect.acquireRelease(
        Effect.sync(() => makeRpcCaptchaHandler(captchaTestLayer)),
        (handler) => Effect.promise(() => handler.dispose())
      );

      const { issue } = yield* Captcha;
      const { svg, cookie } = yield* issue();
      const answer = captchaFromSvg(svg);

      const valid = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: answer })).pipe(
          Effect.provide(rpcClientLayer(RPC_URL, webHandler, cookie))
        )
      );
      const wrong = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: "WRONG1" })).pipe(
          Effect.provide(rpcClientLayer(RPC_URL, webHandler, cookie))
        )
      );
      const missingCookie = yield* Effect.scoped(
        Effect.flatMap(RpcClient.make(RpcCaptcha), (client) => client.isCaptchaValid({ captchaInput: answer })).pipe(
          Effect.provide(rpcClientLayer(RPC_URL, webHandler))
        )
      );

      assert.isTrue(valid);
      assert.isFalse(wrong);
      assert.isFalse(missingCookie);
    })
  ).pipe(Effect.provide(captchaTestLayer))
);
