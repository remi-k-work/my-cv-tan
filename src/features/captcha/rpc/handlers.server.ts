// services, features, and other libraries
import { Effect, Layer } from "effect";
import { RpcCaptcha } from "./requests";
import { Captcha } from "@/features/captcha/services/captcha";
import { makeRpcHandler } from "@/services/rpc";

export const makeRpcCaptchaHandler = <E>(captchaLayer: Layer.Layer<Captcha, E>) =>
  makeRpcHandler(
    RpcCaptcha,
    "/api/rpc/captcha",
    RpcCaptcha.toLayer({
      isCaptchaValid: ({ captchaInput }, { headers }) => Effect.flatMap(Captcha, ({ verify }) => verify(headers, captchaInput)),
    }).pipe(Layer.provide(captchaLayer))
  );

export const handler = makeRpcCaptchaHandler(Captcha.layer);
