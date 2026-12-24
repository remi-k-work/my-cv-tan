import { assert, it } from "@effect/vitest";
import { Effect, Iterable, Random, String } from "effect";
import { createCaptchaSvg } from "../helpers";
import { CAPTCHA_HEIGHT, CAPTCHA_WIDTH, NOISE_RECT_COUNT } from "../constants";

const countMatches = (text: string, pattern: RegExp) => Iterable.size(String.matchAll(text, pattern));
const RECT = /<rect /g;
const TEXT = /<text /g;

it.effect("renders an svg at the declared dimensions, with the noise layer and one text per code point", () =>
  Effect.gen(function* () {
    for (const answer of ["ABCDEF", "𐍈대AB"]) {
      const svg = yield* createCaptchaSvg(answer);

      assert.match(svg, new RegExp(`width="${CAPTCHA_WIDTH}" height="${CAPTCHA_HEIGHT}" viewBox="0 0 ${CAPTCHA_WIDTH} ${CAPTCHA_HEIGHT}"`));
      assert.strictEqual(countMatches(svg, RECT), 1 + NOISE_RECT_COUNT, `noise layer for ${answer}`);
      assert.strictEqual(countMatches(svg, TEXT), Iterable.size(answer), `letters for ${answer}`);
    }
  })
);

it.effect("draws the background's three shade channels independently", () =>
  Effect.gen(function* () {
    const svg = yield* createCaptchaSvg("ABCDEF");

    assert.include(svg, `<rect width="${CAPTCHA_WIDTH}" height="${CAPTCHA_HEIGHT}" fill="rgb(156,143,125)"/>`);
  }).pipe(Random.withSeed("captcha-background"))
);
