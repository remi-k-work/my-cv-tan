// services, features, and other libraries
import { assert, describe, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { getLocale } from "gt-tanstack-start";
import { vi } from "vite-plus/test";
import { Data, localizedExperienceAsset } from "../data";
import { HtmlOutage } from "../html-outage";
import { RequiredDataError } from "@/features/data/domain/required";
import { haveSameExperienceSlugs } from "@/features/experience/domain/helpers";

// assets
import pageHighlightsEn from "@/assets/data/en/page-highlights.json";
import pageHighlightsPl from "@/assets/data/pl/page-highlights.json";
import experiencePl from "@/assets/data/pl/experience.json";
import educationPl from "@/assets/data/pl/education.json";

vi.mock("gt-tanstack-start", () => ({ getLocale: vi.fn<() => string>(() => "en") }));

it.effect("localized experience assets keep the same unique canonical route identities", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    const english = yield* data.experienceList(Option.some("en"));
    const polish = yield* data.experienceList(Option.some("pl"));

    assert.isTrue(Option.isSome(english) && Option.isSome(polish) && haveSameExperienceSlugs(english.value, polish.value));
  }).pipe(Effect.provide(Data.layer))
);

it.effect("randomPageHighlights selects from the requested locale", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    const english = yield* data.randomPageHighlights(Option.some("en"));
    const polish = yield* data.randomPageHighlights(Option.some("pl"));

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

it.effect("data accessors resolve an implicit request locale when they execute", () =>
  Effect.gen(function* () {
    const data = yield* Data;
    const locale = vi.mocked(getLocale);
    locale.mockReturnValue("en");

    const randomPageHighlights = data.randomPageHighlights(Option.none());
    const experienceList = data.experienceList(Option.none());
    const educationList = data.educationList(Option.none());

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

it.effect("required dataset accessors fail with the named asset when unavailable", () =>
  Effect.gen(function* () {
    const { requiredExperienceList, requiredEducationList } = yield* Data;

    const expErr = yield* Effect.flip(requiredExperienceList("pl"));
    assert.strictEqual(expErr._tag, "RequiredDataError");
    assert.strictEqual(expErr.dataset, "experience list");

    const eduErr = yield* Effect.flip(requiredEducationList("en"));
    assert.strictEqual(eduErr._tag, "RequiredDataError");
    assert.strictEqual(eduErr.dataset, "education list");
  }).pipe(
    Effect.provide(
      Layer.succeed(
        Data,
        Data.of({
          randomPageHighlights: () => Effect.succeedNone,
          experienceList: () => Effect.succeedNone,
          educationList: () => Effect.succeedNone,
          requiredExperienceList: () =>
            Effect.fail(new RequiredDataError({ dataset: "experience list", message: "Required data is unavailable: experience list" })),
          requiredEducationList: () =>
            Effect.fail(new RequiredDataError({ dataset: "education list", message: "Required data is unavailable: education list" })),
        })
      )
    )
  )
);

describe("localizedExperienceAsset", () => {
  const english = Option.some([{ slug: "alpha" }, { slug: "beta" }]);
  const polish = Option.some([{ slug: "beta" }, { slug: "alpha" }]);
  const unpublished: Record<"en" | "pl", Option.Option<ReadonlyArray<{ readonly slug: string }>>> = { en: Option.none(), pl: Option.none() };

  it("publishes both locales when each bundle decodes to the same unique canonical routes", () => {
    assert.deepStrictEqual(localizedExperienceAsset(english, polish), { en: english, pl: polish });
  });

  it("drops both locales when the two bundles decode to different canonical routes", () => {
    assert.deepStrictEqual(localizedExperienceAsset(english, Option.some([{ slug: "alpha" }])), unpublished);
  });

  it("drops both locales when either bundle names the same canonical route twice", () => {
    assert.deepStrictEqual(localizedExperienceAsset(english, Option.some([{ slug: "alpha" }, { slug: "alpha" }])), unpublished);
  });

  it("keeps a valid locale that decoded when the other bundle is missing", () => {
    assert.deepStrictEqual(localizedExperienceAsset(english, Option.none()), { en: english, pl: Option.none() });
    assert.deepStrictEqual(localizedExperienceAsset(Option.none(), polish), { en: Option.none(), pl: polish });
  });

  it("drops a locale with duplicate routes even when the other bundle is missing", () => {
    const duplicated = Option.some([{ slug: "alpha" }, { slug: "alpha" }]);

    assert.deepStrictEqual(localizedExperienceAsset(duplicated, Option.none()), unpublished);
    assert.deepStrictEqual(localizedExperienceAsset(Option.none(), duplicated), unpublished);
  });
});

it.effect("required HTML data failures preserve the rendered error page and return a non-cacheable 503", () =>
  Effect.gen(function* () {
    const outage = yield* HtmlOutage;
    const request = new Request("https://www.remiforge.dev/education");
    const errorResponse = new Response("<!doctype html><title>Error</title>", {
      status: 500,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });

    yield* outage.mark(request, new RequiredDataError({ dataset: "education list", message: "missing" }));
    const response = yield* outage.apply(request, errorResponse);

    assert.strictEqual(response.status, 503);
    assert.strictEqual(response.headers.get("Content-Type"), "text/html; charset=utf-8");
    assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
    assert.strictEqual(response.headers.get("X-Robots-Tag"), "noindex, follow");
    assert.strictEqual(response.headers.get("Retry-After"), "300");
    assert.strictEqual(yield* Effect.promise(() => response.text()), "<!doctype html><title>Error</title>");
  }).pipe(Effect.provide(HtmlOutage.layer))
);

it.effect("ordinary HTML 404 responses keep their status and headers", () =>
  Effect.gen(function* () {
    const outage = yield* HtmlOutage;
    const request = new Request("https://www.remiforge.dev/missing");
    const notFound = new Response("Not found", { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });

    yield* outage.mark(request, new Error("missing slug"));
    const returned = yield* outage.apply(request, notFound);
    assert.strictEqual(returned, notFound);
    assert.isNull(returned.headers.get("Retry-After"));
  }).pipe(Effect.provide(HtmlOutage.layer))
);
