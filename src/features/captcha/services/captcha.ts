// services, features, and other libraries
import { Array, Bytes, Config, Context, Effect, Layer, Option, pipe, Record, Redacted, Schema, String } from "effect";
import { Mac, SecureRandom } from "effect/crypto";
import { Base64Url } from "effect/encoding";
import { Cookies, Headers } from "effect/http";
import { BrowserCrypto } from "@effect/platform-browser";
import { createCaptchaSvg } from "@/features/captcha/domain/helpers";
import { CaptchaError } from "@/domain/errors";

// types
import type { CryptoError } from "effect/crypto";

// constants
import { PERMITTED_CHARS, SALT_BYTES, STRENGTH } from "@/features/captcha/domain/constants";

const CAPTCHA_COOKIE_NAME = "captcha";
const CAPTCHA_COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax", path: "/", secure: import.meta.env.PROD } as const satisfies Cookies.Cookie["options"];

const textEncoder = new TextEncoder();

// The sealed value is exactly two base64url segments (salt.tag); anything else is a
// mismatch, not an error; built once at module scope and reused on every verification
const decodeSealed = Schema.decodeUnknownOption(Schema.Tuple([Schema.Uint8ArrayFromBase64Url, Schema.Uint8ArrayFromBase64Url]));

const captchaMessage = (salt: Uint8Array, captchaString: string) => Bytes.concat([salt, textEncoder.encode(captchaString)]);

export class Captcha extends Context.Service<Captcha>()("my-cv-v4-tan/features/captcha/services/Captcha", {
  make: Effect.gen(function* () {
    const secureRandom = yield* SecureRandom.SecureRandom;
    const mac = yield* Mac.Mac;

    // Read the signing secret once when the service boots, like the other feature services; it stays
    // Redacted until the key derivation, the only place that needs the plaintext
    const secret = yield* Config.Redacted("SESSION_SECRET");
    const key = yield* Mac.key(Mac.hmacSha256, textEncoder.encode(Redacted.value(secret)));

    // One draw per character over the alphabet's half-open index range, then projection into its characters
    const generate = Effect.map(Effect.replicateEffect(STRENGTH)(secureRandom.intBetween(0, String.length(PERMITTED_CHARS), { halfOpen: true })), (indices) =>
      pipe(
        indices,
        Array.map((index) => PERMITTED_CHARS[index]),
        Array.join("")
      )
    );

    const seal = Effect.fnUntraced(function* (captchaString: string) {
      const salt = yield* secureRandom.randomBytes(SALT_BYTES);
      const commitment = yield* mac.sign(key, captchaMessage(salt, captchaString));
      return `${Base64Url.encode(salt)}.${Base64Url.encode(commitment)}`;
    });

    const issue = Effect.fnUntraced(
      function* () {
        const captchaString = yield* generate;

        // Sealing the commitment and rendering the SVG are independent, so run them together
        const [sealed, svg] = yield* Effect.all([seal(captchaString), createCaptchaSvg(captchaString)], { concurrency: "unbounded" });
        const cookie = yield* Effect.fromResult(Cookies.makeCookie(CAPTCHA_COOKIE_NAME, sealed, CAPTCHA_COOKIE_OPTIONS));
        return { svg, cookie } as const;
      },
      Effect.mapError((error) => new CaptchaError({ cause: error }))
    );

    const failedVerification: Effect.Effect<boolean, CryptoError.CryptoError> = Effect.succeed(false);
    const verifyCommitment = (sealed: string, captchaInput: string): Effect.Effect<boolean, CryptoError.CryptoError> =>
      Option.match(decodeSealed(String.split(sealed, ".")), {
        // A malformed seal is a failed verification, not an error: there is no commitment to compare against
        onNone: () => failedVerification,
        onSome: ([salt, expected]) => mac.verify(key, expected, captchaMessage(salt, captchaInput)),
      });

    const verify = (headers: Headers.Headers, captchaInput: string) =>
      pipe(
        Headers.get(headers, "cookie"),
        Option.map(Cookies.parseHeader),
        Option.flatMap(Record.get(CAPTCHA_COOKIE_NAME)),
        Option.match({
          // A missing captcha cookie is a failed verification, not an error: there is no sealed
          // commitment to compare against
          onNone: () => failedVerification,
          onSome: (sealed) => verifyCommitment(sealed, captchaInput),
        }),
        Effect.mapError((error) => new CaptchaError({ cause: error }))
      );

    return { issue, verify } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide([BrowserCrypto.layerSecureRandom, BrowserCrypto.layerMac]));
}
