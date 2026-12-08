// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { ConfigProvider, Effect, Layer } from "effect";
import { Headers } from "effect/http";
import { Captcha } from "@/features/captcha/services/captcha";
import { makeCaptchaHttpHandler } from "../handlers.server";

// constants
import { CAPTCHA_CACHE_CONTROL, CAPTCHA_COOKIE_NAME } from "@/features/captcha/domain/constants";

const SECRETS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "test-session-secret" }));
const CAPTCHA = Captcha.layer.pipe(Layer.provide(SECRETS));

const captchaFromSvg = (svg: string) => Array.from(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g), (match) => match[1]).join("");

it.effect("GET /api/captcha returns an SVG, non-cacheable headers, and a verifiable commitment cookie", () =>
  Effect.gen(function* () {
    const webHandler = makeCaptchaHttpHandler(CAPTCHA);

    try {
      const response = yield* Effect.promise(() => webHandler.handler(new Request("https://www.remiforge.dev/api/captcha")));
      const svg = yield* Effect.promise(() => response.text());
      const setCookie = response.headers.get("set-cookie") ?? "";
      const sealed = new RegExp(`${CAPTCHA_COOKIE_NAME}=([^;]+)`).exec(setCookie)?.[1];

      assert.strictEqual(response.status, 200);
      assert.include(response.headers.get("content-type") ?? "", "image/svg+xml");
      assert.strictEqual(response.headers.get("cache-control"), CAPTCHA_CACHE_CONTROL);
      assert.include(setCookie, "HttpOnly");
      assert.isDefined(sealed);

      const { verify } = yield* Captcha;
      const cookieHeader = Headers.fromInput({ cookie: `${CAPTCHA_COOKIE_NAME}=${sealed}` });
      assert.isTrue(yield* verify(cookieHeader, captchaFromSvg(svg)));
    } finally {
      yield* Effect.promise(() => webHandler.dispose());
    }
  }).pipe(Effect.provide(CAPTCHA))
);
