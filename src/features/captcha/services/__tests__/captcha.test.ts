// services, features, and other libraries
import { assert, describe, it } from "@effect/vitest";
import { Array, ConfigProvider, Effect, Layer } from "effect";
import { Base64Url } from "effect/encoding";
import { SecureRandom } from "effect/crypto";
import { Headers } from "effect/http";
import type { Cookies } from "effect/http";
import { BrowserCrypto } from "@effect/platform-browser";
import { Captcha } from "../captcha";

// constants
import { PERMITTED_CHARS, STRENGTH } from "@/features/captcha/domain/constants";

// The service reads its signing secret from Config when it boots, so the tests supply one from a
// record rather than depending on the ambient environment (or on one being configured)
const SECRETS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "test-session-secret" }));
const OTHER_SECRETS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ SESSION_SECRET: "other-session-secret" }));

// One layer for every case: the captcha service over the secrets it reads at construction
const CAPTCHA = Captcha.layer.pipe(Layer.provide(SECRETS));
const OTHER_CAPTCHA = Captcha.layer.pipe(Layer.provide(OTHER_SECRETS));

// Drive every index draw to the upper boundary so the generator proves that the whole alphabet is
// reachable without relying on a probabilistic test eventually drawing its final character
const LAST_CHAR_RANDOM = Layer.effect(
  SecureRandom.SecureRandom,
  Effect.map(SecureRandom.SecureRandom, (random) => ({
    ...random,
    intBetween: (_min: number, max: number, options?: { readonly halfOpen?: boolean }) => Effect.succeed(options?.halfOpen === true ? max - 1 : max),
  }))
).pipe(Layer.provide(BrowserCrypto.layerSecureRandom));
const LAST_CHAR_CAPTCHA = Layer.effect(Captcha, Captcha.make).pipe(Layer.provide([SECRETS, BrowserCrypto.layerMac, LAST_CHAR_RANDOM]));

// Cookie header carrying one commitment, built the way a browser sends it back
const cookieHeader = (cookie: Cookies.Cookie) => Headers.fromInput({ cookie: `${cookie.name}=${cookie.value}` });

const captchaFromSvg = (svg: string) =>
  Array.join(
    Array.map(Array.fromIterable(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g)), (match) => match[1]),
    ""
  );

describe("Captcha", () => {
  it.effect("issue draws the permitted alphabet at the field's declared length", () =>
    Effect.gen(function* () {
      const { issue } = yield* Captcha;

      for (const { svg } of yield* Effect.replicateEffect(issue, 16)) {
        const captcha = captchaFromSvg(svg);
        assert.strictEqual(captcha.length, STRENGTH);
        assert.isTrue(
          Array.every(Array.fromIterable(captcha), (char) => PERMITTED_CHARS.includes(char)),
          `"${captcha}" left the alphabet`
        );
      }
    }).pipe(Effect.provide(CAPTCHA))
  );

  it.effect("issue returns a validated commitment cookie with the service's cookie options", () =>
    Effect.gen(function* () {
      const { issue } = yield* Captcha;
      const { cookie } = yield* issue;

      assert.strictEqual(cookie.name, "captcha");
      assert.isTrue(cookie.options?.httpOnly);
      assert.strictEqual(cookie.options?.sameSite, "lax");
      assert.strictEqual(cookie.options?.path, "/");
      assert.strictEqual(cookie.options?.secure, import.meta.env.PROD);
    }).pipe(Effect.provide(CAPTCHA))
  );

  it.effect("issue includes the final permitted character in its random range", () =>
    Effect.gen(function* () {
      const { issue } = yield* Captcha;
      const { svg } = yield* issue;

      assert.strictEqual(captchaFromSvg(svg), PERMITTED_CHARS.slice(-1).repeat(STRENGTH));
    }).pipe(Effect.provide(LAST_CHAR_CAPTCHA))
  );

  it.effect("an issued challenge verifies only against the same answer", () =>
    Effect.gen(function* () {
      const { issue, verify } = yield* Captcha;

      const { svg, cookie } = yield* issue;
      const captcha = captchaFromSvg(svg);
      const headers = cookieHeader(cookie);

      assert.isTrue(yield* verify(headers, captcha));
      assert.isFalse(yield* verify(headers, `${captcha}x`));
      assert.isFalse(yield* verify(headers, captcha.slice(0, -1)));
      assert.isFalse(yield* verify(headers, ""));
    }).pipe(Effect.provide(CAPTCHA))
  );

  it.effect("a commitment does not validate an answer from another challenge or another signing key", () =>
    Effect.gen(function* () {
      const first = yield* Effect.flatMap(Captcha, ({ issue }) => issue).pipe(Effect.provide(CAPTCHA));
      const second = yield* Effect.flatMap(Captcha, ({ issue }) => issue).pipe(Effect.provide(CAPTCHA));
      const firstAnswer = captchaFromSvg(first.svg);
      const secondAnswer = captchaFromSvg(second.svg);

      if (firstAnswer !== secondAnswer) {
        assert.isFalse(yield* Effect.flatMap(Captcha, ({ verify }) => verify(cookieHeader(first.cookie), secondAnswer)).pipe(Effect.provide(CAPTCHA)));
      }

      assert.isFalse(yield* Effect.flatMap(Captcha, ({ verify }) => verify(cookieHeader(first.cookie), firstAnswer)).pipe(Effect.provide(OTHER_CAPTCHA)));
    })
  );

  it.effect("a request with a missing, malformed, or wrong-length commitment is a failed verification, not an error", () =>
    Effect.gen(function* () {
      const { issue, verify } = yield* Captcha;

      const { svg, cookie } = yield* issue;
      const captcha = captchaFromSvg(svg);
      const [salt, tag] = cookie.value.split(".") as [string, string];
      const tagBytes = Base64Url.decode(tag);
      const truncated = `${salt}.${Base64Url.encode(tagBytes instanceof Uint8Array ? tagBytes.slice(0, -1) : new Uint8Array(0))}`;
      const padded = `${salt}.${Base64Url.encode(new Uint8Array((tagBytes instanceof Uint8Array ? tagBytes.length : 32) + 1))}`;

      const unreadable: ReadonlyArray<Headers.Headers> = [
        Headers.fromInput({}),
        Headers.fromInput({ cookie: `other=${cookie.value}` }),
        Headers.fromInput({ cookie: `${cookie.name}=only-one-segment` }),
        Headers.fromInput({ cookie: `${cookie.name}=${cookie.value}.extra` }),
        Headers.fromInput({ cookie: `${cookie.name}=${truncated}` }),
        Headers.fromInput({ cookie: `${cookie.name}=${padded}` }),
      ];

      for (const headers of unreadable) {
        assert.isFalse(yield* verify(headers, captcha));
      }
    }).pipe(Effect.provide(CAPTCHA))
  );
});
