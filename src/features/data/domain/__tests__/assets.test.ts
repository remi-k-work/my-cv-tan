// services, features, and other libraries
import { assert, describe, it } from "@effect/vitest";
import { Option } from "effect";
import { localizedExperienceAsset } from "../assets";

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

  it("drops both locales when the English bundle repeats a route and Polish is valid", () => {
    assert.deepStrictEqual(localizedExperienceAsset(Option.some([{ slug: "alpha" }, { slug: "alpha" }]), polish), unpublished);
  });

  it("drops both locales when Polish adds a route the English bundle never names", () => {
    assert.deepStrictEqual(localizedExperienceAsset(english, Option.some([{ slug: "alpha" }, { slug: "beta" }, { slug: "gamma" }])), unpublished);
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
