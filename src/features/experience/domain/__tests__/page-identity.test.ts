import { assert, it } from "@effect/vitest";
import { SOCIAL_IMAGE_SIZE } from "@/domain/site";
import { experienceImagePath, experienceSocialImage, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "../images";
import { experiencePageAddress, experiencePageIdentity } from "../page-identity";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";

await initializeTranslations();

it("derives canonical, path, twinPath, twinUrl, title and description from one experience", () => {
  const identity = experiencePageIdentity(sampleExperience, testLocalizer("en"));
  const address = experiencePageAddress(sampleExperience.slug);

  assert.strictEqual(identity.path, "/sample-role");
  assert.strictEqual(identity.canonical, "https://www.remiforge.dev/sample-role");
  assert.strictEqual(identity.twinPath, "/sample-role.md");
  assert.strictEqual(identity.twinUrl, "https://www.remiforge.dev/sample-role.md");
  assert.strictEqual(identity.twinUrl, address.twinUrl);
  assert.strictEqual(identity.title, "Portfolio project: Full-Stack Developer");
  assert.strictEqual(identity.description, "Built things with care.");
  assert.strictEqual(identity.language, "en");
  assert.deepStrictEqual(identity.experience, sampleExperience);
});

it("normalizes authored layout whitespace before publishing snippet metadata", () => {
  const identity = experiencePageIdentity(
    {
      ...sampleExperience,
      role: "  Full-Stack\nDeveloper  ",
      company: "Sample\tCo",
      txt: "Built things\n\nwith\t care.  ",
      kind: "employment",
    },
    testLocalizer("en")
  );

  assert.strictEqual(identity.title, "Full-Stack Developer at Sample Co");
  assert.strictEqual(identity.description, "Built things with care.");
});

it("image projections share one encoded path segment and their published dimensions", () => {
  const screenshotFor = (imageName: string) => experiencePageIdentity({ ...sampleExperience, imageName }, testLocalizer("en")).screenshot;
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
