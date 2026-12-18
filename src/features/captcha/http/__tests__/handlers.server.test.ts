// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { ConfigProvider, Effect, Layer } from "effect";
import { Headers } from "effect/http";
import { Captcha } from "@/features/captcha/services/captcha";
import { makeCaptchaHttpHandler } from "../handlers.server";

// constants
import { CAPTCHA_CACHE_CONTROL } from "@/features/captcha/domain/constants";

const SECRETS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "test-session-secret" }));
const CAPTCHA = Captcha.layer.pipe(Layer.provide(SECRETS));

const captchaFromSvg = (svg: string) => Array.from(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g), (match) => match[1]).join("");

it.effect("GET /api/captcha returns an SVG, non-cacheable headers, and a verifiable commitment cookie", () =>
  Effect.scoped(
    Effect.gen(function* () {
      const webHandler = yield* Effect.acquireRelease(
        Effect.sync(() => makeCaptchaHttpHandler(CAPTCHA)),
        (handler) => Effect.promise(() => handler.dispose())
      );

      const response = yield* Effect.promise(() => webHandler.handler(new Request("https://www.remiforge.dev/api/captcha")));
      const svg = yield* Effect.promise(() => response.text());
      const setCookie = response.headers.get("set-cookie") ?? "";
      const cookiePair = setCookie.split(";", 1)[0];

      assert.strictEqual(response.status, 200);
      assert.include(response.headers.get("content-type") ?? "", "image/svg+xml");
      assert.strictEqual(response.headers.get("cache-control"), CAPTCHA_CACHE_CONTROL);
      assert.include(setCookie, "HttpOnly");
      assert.notStrictEqual(cookiePair, "");

      const { verify } = yield* Captcha;
      const cookieHeader = Headers.fromInput({ cookie: cookiePair });
      assert.isTrue(yield* verify(cookieHeader, captchaFromSvg(svg)));
    })
  ).pipe(Effect.provide(CAPTCHA))
);
