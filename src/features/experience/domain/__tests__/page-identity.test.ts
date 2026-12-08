import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { SOCIAL_IMAGE_SIZE } from "@/domain/constants";
import { SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "../constants";
import { experienceKeywords, experienceLinks, experiencePageIdentity, experienceSocialImage } from "../page-identity";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";

// The headline is dictionary source, so the Polish assertion below needs the primed translator
await initializeTranslations();

it("derives canonical, path, twinPath, title and description from one experience", () => {
  const identity = experiencePageIdentity(sampleExperience, testLocalizer("en"));

  assert.strictEqual(identity.path, "/sample-role");
  assert.strictEqual(identity.canonical, "https://www.remiforge.dev/sample-role");
  assert.strictEqual(identity.twinPath, "/sample-role.md");
  assert.strictEqual(identity.title, "Portfolio project: Full-Stack Developer");
  assert.strictEqual(identity.description, "Built things with care.");
  assert.strictEqual(identity.language, "en");
  assert.deepStrictEqual(identity.experience, sampleExperience);
  assert.deepStrictEqual(experienceKeywords({ skillsUsed: ["TypeScript", " TypeScript\n ", "React"] }), ["TypeScript", "React"]);
  assert.deepStrictEqual(experienceLinks({ gitHubLink: "https://github.com/example/repo", liveLink: "javascript:alert(1)", videoLink: undefined }), {
    repository: Option.some("https://github.com/example/repo"),
    live: Option.none(),
    video: Option.none(),
  });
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

it("localizes the title without changing canonical addresses", () => {
  const en = experiencePageIdentity(sampleExperience, testLocalizer("en"));
  const pl = experiencePageIdentity(sampleExperience, testLocalizer("pl"));

  // Same canonical/path regardless of language
  assert.strictEqual(en.canonical, pl.canonical);
  assert.strictEqual(en.path, pl.path);
  assert.strictEqual(en.twinPath, pl.twinPath);
  // Localized title differs
  assert.notStrictEqual(en.title, pl.title);
});

it("experience identity resolves the required WebP facts", () => {
  const screenshotFor = (imageName: string) => experiencePageIdentity({ ...sampleExperience, imageName }, testLocalizer("en")).screenshot;
  const published = {
    src: "https://www.remiforge.dev/images/01-a.webp",
    mime: "image/webp",
    width: SCREENSHOT_WIDTH,
    height: SCREENSHOT_HEIGHT,
  } as const;

  assert.deepStrictEqual(screenshotFor("01"), published);
  // The name is trimmed, so stray formatting whitespace still resolves the file the UI renders
  assert.deepStrictEqual(screenshotFor(" 01 "), published);
  // The name is one path segment, so a hostile value cannot escape /images/
  assert.strictEqual(screenshotFor("../secret").src, "https://www.remiforge.dev/images/..%2Fsecret-a.webp");
});

it("experienceSocialImage resolves a separate JPEG card with standard social dimensions", () => {
  assert.deepStrictEqual(experienceSocialImage(" 01 "), {
    src: "https://www.remiforge.dev/images/01-social.jpg",
    mime: "image/jpeg",
    ...SOCIAL_IMAGE_SIZE,
  });
});

it("encodes slugs consistently in path, canonical and twinPath", () => {
  const identity = experiencePageIdentity({ ...sampleExperience, slug: "role (senior) & more" }, testLocalizer("en"));
  const encoded = "/role%20%28senior%29%20%26%20more";

  assert.strictEqual(identity.path, encoded);
  assert.strictEqual(identity.canonical, `https://www.remiforge.dev${encoded}`);
  assert.strictEqual(identity.twinPath, `${encoded}.md`);
});
