import { assert, it } from "@effect/vitest";
import { SOCIAL_IMAGE_SIZE } from "@/domain/site";
import { experienceImagePath, experienceSocialImage, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "../images";
import { experiencePageProjection } from "../page-projection";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";

await initializeTranslations();

it("normalizes authored layout whitespace before publishing snippet metadata", () => {
  const projection = experiencePageProjection(
    {
      ...sampleExperience,
      role: "  Full-Stack\nDeveloper  ",
      company: "Sample\tCo",
      txt: "Built things\n\nwith\t care.  ",
      kind: "employment",
    },
    testLocalizer("en")
  );

  assert.strictEqual(projection.title, "Full-Stack Developer at Sample Co");
  assert.strictEqual(projection.description, "Built things with care.");
});

it("image projections share one encoded path segment and their published dimensions", () => {
  const screenshotFor = (imageName: string) => experiencePageProjection({ ...sampleExperience, imageName }, testLocalizer("en")).screenshot;
  const published = {
    src: "https://www.remiforge.dev/images/01-a.webp",
    mime: "image/webp",
    width: SCREENSHOT_WIDTH,
    height: SCREENSHOT_HEIGHT,
  } as const;

  assert.deepStrictEqual(screenshotFor("01"), published);
  assert.deepStrictEqual(screenshotFor(" 01 "), published);
  assert.strictEqual(screenshotFor("../secret").src, "https://www.remiforge.dev/images/..%2Fsecret-a.webp");
  assert.strictEqual(experienceImagePath("shot/name?dark#crop", "b"), "/images/shot%2Fname%3Fdark%23crop-b.webp");
  assert.deepStrictEqual(experienceSocialImage(" 01 "), {
    src: "https://www.remiforge.dev/images/01-social.jpg",
    mime: "image/jpeg",
    ...SOCIAL_IMAGE_SIZE,
  });
});
