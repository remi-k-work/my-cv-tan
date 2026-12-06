import { assert, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { getLocale } from "gt-tanstack-start";
import { vi } from "vite-plus/test";
import { Data } from "../data";
import { haveSameExperienceSlugs } from "@/features/experience/domain/helpers";

import pageHighlightsEn from "@/assets/data/en/page-highlights.json";
import pageHighlightsPl from "@/assets/data/pl/page-highlights.json";
import experiencePl from "@/assets/data/pl/experience.json";
import educationPl from "@/assets/data/pl/education.json";

vi.mock("gt-tanstack-start", () => ({ getLocale: vi.fn<() => string>(() => "en") }));

const locale = vi.mocked(getLocale);

it.effect("localized experience assets keep the same unique canonical route identities", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    locale.mockReturnValue("en");
    const english = yield* data.experienceList;
    locale.mockReturnValue("pl");
    const polish = yield* data.experienceList;

    assert.isTrue(Option.isSome(english) && Option.isSome(polish) && haveSameExperienceSlugs(english.value, polish.value));
  }).pipe(Effect.provide(Data.layer))
);

it.effect("randomPageHighlights selects from the request locale", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    locale.mockReturnValue("en");
    const english = yield* data.randomPageHighlights;
    locale.mockReturnValue("pl");
    const polish = yield* data.randomPageHighlights;

    assert.isTrue(
      Option.match(english, {
        onNone: () => false,
        onSome: (entry) => pageHighlightsEn.some((variant) => variant["/"].eyebrow === entry["/"].eyebrow),
      })
    );
    assert.isTrue(
      Option.match(polish, {
        onNone: () => false,
        onSome: (entry) => pageHighlightsPl.some((variant) => variant["/"].eyebrow === entry["/"].eyebrow),
      })
    );
  }).pipe(Effect.provide(Data.layer))
);

it.effect("data accessors resolve the request locale when they execute", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    locale.mockReturnValue("en");

    const { randomPageHighlights, experienceList, educationList } = data;

    locale.mockReturnValue("pl");
    const [randomHighlights, experiences, education] = yield* Effect.all([randomPageHighlights, experienceList, educationList]);

    assert.isTrue(
      Option.match(randomHighlights, {
        onNone: () => false,
        onSome: (entry) => pageHighlightsPl.some((variant) => variant["/"].eyebrow === entry["/"].eyebrow),
      })
    );
    assert.deepStrictEqual(
      Option.getOrThrow(experiences).map(({ slug }) => slug),
      experiencePl.map(({ slug }) => slug)
    );
    assert.strictEqual(Option.getOrThrow(experiences)[0].role, experiencePl[0].role);
    assert.deepStrictEqual(Option.getOrThrow(education), educationPl);
  }).pipe(Effect.provide(Data.layer))
);
