// services, features, and other libraries
import { Effect, Layer } from "effect";
import { HttpEffect, HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import { HttpApiBuilder, HttpApiSchema } from "effect/http-api";
import { Captcha } from "@/features/captcha/services/captcha";
import { CaptchaApi } from "./api";

// constants
import { CAPTCHA_CACHE_CONTROL, CAPTCHA_COOKIE_NAME, CAPTCHA_COOKIE_OPTIONS } from "@/features/captcha/domain/constants";

const CaptchaApiHandlers = HttpApiBuilder.group(
  CaptchaApi,
  "Captcha",
  Effect.fn("CaptchaApiHandlers")(function* (handlers) {
    const { issue } = yield* Captcha;

    return handlers.handle(
      "captcha",
      Effect.fnUntraced(
        function* () {
          const { svg, sealed } = yield* issue;

          yield* HttpEffect.appendPreResponseHandler((_request, response) =>
            HttpServerResponse.setCookie(response, CAPTCHA_COOKIE_NAME, sealed, CAPTCHA_COOKIE_OPTIONS).pipe(
              // Without its commitment cookie the SVG cannot be solved, so fail the whole captcha
              Effect.catchTag("CookiesError", (error) =>
                Effect.logError("[CAPTCHA]: failed to set captcha cookie", error).pipe(
                  Effect.as(HttpServerResponse.text("Captcha temporarily unavailable", { status: 500 }))
                )
              )
            )
          );
          return HttpApiSchema.withHeaders({ body: svg, headers: { "Cache-Control": CAPTCHA_CACHE_CONTROL } as const });
        },
        // Sealing failures are a real error condition (bad seal, missing entropy), not a reason to
        // kill the connection: log with context and answer with a 500 instead of terminating abruptly
        Effect.catchTag("CaptchaError", (error) =>
          Effect.logError("[CAPTCHA]: captcha sealing failed", error).pipe(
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
