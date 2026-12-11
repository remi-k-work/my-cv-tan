import { assert, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { Data } from "../data";

import pageHighlightsEn from "@/assets/data/en/page-highlights.json";
import pageHighlightsPl from "@/assets/data/pl/page-highlights.json";
import experiencePl from "@/assets/data/pl/experience.json";
import educationPl from "@/assets/data/pl/education.json";

// Independent oracle: it must not import the production publication rule, so a bug there cannot
// vouch for the shipped output it produced
const sortedUniqueSlugs = (experiences: ReadonlyArray<{ readonly slug: string }>) => {
  const slugs = experiences.map(({ slug }) => slug);

  assert.strictEqual(new Set(slugs).size, slugs.length, "the published bundle keeps unique canonical routes");
  return [...slugs].sort();
};

it.effect("localized experience assets keep the same unique canonical route identities", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    const english = yield* data.experienceList("en");
    const polish = yield* data.experienceList("pl");

    assert.isTrue(Option.isSome(english) && Option.isSome(polish));
    assert.deepStrictEqual(sortedUniqueSlugs(Option.getOrThrow(english)), sortedUniqueSlugs(Option.getOrThrow(polish)));
  }).pipe(Effect.provide(Data.layer))
);

it.effect("randomPageHighlights selects from the requested language", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    const english = yield* data.randomPageHighlights("en");
    const polish = yield* data.randomPageHighlights("pl");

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

it.effect("data reads capture the language they are created with", () =>
  Effect.gen(function* () {
    const data = yield* Data;

    // Create the Polish reads first, then create and run English reads; the Polish effects must stay Polish
    const polishHighlights = data.randomPageHighlights("pl");
    const polishExperiences = data.experienceList("pl");
    const polishEducation = data.educationList("pl");

    yield* data.randomPageHighlights("en");
    yield* data.experienceList("en");
    yield* data.educationList("en");

    const [randomHighlights, experiences, education] = yield* Effect.all([polishHighlights, polishExperiences, polishEducation]);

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
