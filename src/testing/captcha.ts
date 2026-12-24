// services, features, and other libraries
import { Array, ConfigProvider, Layer, pipe, String } from "effect";
import { Captcha } from "@/features/captcha/services/captcha";

// constants
// The SVG renderer writes each answer character into a <text> element; the global pattern reads them back in draw order
const TEXT_ELEMENT = /<text[^>]*>([^<]+)<\/text>/g;

// The captcha service signs commitments with SESSION_SECRET, so its tests provide the env record production reads
export const captchaSecretsLayer = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "test-session-secret" }));

// The captcha service wired for tests
export const captchaTestLayer = Captcha.layer.pipe(Layer.provide(captchaSecretsLayer));

// Reads the answer characters back out of a rendered captcha SVG
export const captchaFromSvg = (svg: string) =>
  pipe(
    svg,
    String.matchAll(TEXT_ELEMENT),
    Array.fromIterable,
    Array.map((match) => match[1]),
    Array.join("")
  );
