// services, features, and other libraries
import { Effect, Layer } from "effect";
import { Cookies, HttpEffect, HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import { HttpApiBuilder, HttpApiSchema } from "effect/http-api";
import { Captcha } from "@/features/captcha/services/captcha";
import { CaptchaApi } from "./api";

// constants
import { CAPTCHA_CACHE_CONTROL } from "@/features/captcha/domain/constants";

const CaptchaApiHandlers = HttpApiBuilder.group(
  CaptchaApi,
  "Captcha",
  Effect.fn("CaptchaApiHandlers")(function* (handlers) {
    const { issue } = yield* Captcha;

    return handlers.handle(
      "captcha",
      Effect.fnUntraced(
        function* () {
          const { svg, cookie } = yield* issue();

          // The service has already validated the cookie; attaching it is the only response concern here
          yield* HttpEffect.appendPreResponseHandler((_request, response) =>
            Effect.succeed(HttpServerResponse.updateCookies(response, (cookies) => Cookies.setCookie(cookies, cookie)))
          );
          return HttpApiSchema.withHeaders({ body: svg, headers: { "Cache-Control": CAPTCHA_CACHE_CONTROL } as const });
        },
        // Issuance failures are a real error condition (bad seal, missing entropy, invalid cookie),
        // not a reason to kill the connection: log with context and answer with a 500 instead
        Effect.catchTag("CaptchaError", (error) =>
          Effect.logError("[CAPTCHA]: captcha issuance failed", error).pipe(
            Effect.as(HttpServerResponse.text("Captcha temporarily unavailable", { status: 500 }))
          )
        )
      )
    );
  })
);

export const makeCaptchaHttpHandler = <E>(captchaLayer: Layer.Layer<Captcha, E>) => {
  const routes = HttpApiBuilder.layer(CaptchaApi).pipe(Layer.provide(CaptchaApiHandlers.pipe(Layer.provide(captchaLayer))));
  return HttpRouter.toWebHandler(routes.pipe(Layer.provide(HttpServer.layerServices)), { disableLogger: true });
};

export const handler = makeCaptchaHttpHandler(Captcha.layer);
