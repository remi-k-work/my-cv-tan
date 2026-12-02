// Direct unit tests for the experience SEO identity builder.
// The HTML head, JSON-LD graph and Markdown twin all derive from this one record,
// so its fields must be correct and consistent on their own.

import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "../constants";
import { experienceKeywords, experienceLinks, experiencePageIdentity, experienceScreenshot, experienceSection } from "../page-identity";
import { META_DESCRIPTION_LENGTH } from "@/domain/constants";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";

// The headline is dictionary source, so the Polish assertion below needs the primed translator
await initializeTranslations();

it("derives canonical, path, markdownPath, title and description from one experience", () => {
  const identity = experiencePageIdentity({ experience: sampleExperience, ...testLocalizer("en") });

  assert.strictEqual(identity.path, "/sample-role");
  assert.strictEqual(identity.canonical, "https://www.remiforge.dev/sample-role");
  assert.strictEqual(identity.markdownPath, "/sample-role.md");
  assert.strictEqual(identity.title, "Portfolio project: Full-Stack Developer");
  assert.strictEqual(identity.description, "Built things with care.");
  assert.strictEqual(identity.language, "en");
  assert.deepStrictEqual(identity.experience, sampleExperience);
  assert.strictEqual(experienceSection(sampleExperience), "portfolio");
  assert.strictEqual(experienceSection({ type: "e" }), "employment");
  assert.deepStrictEqual(experienceKeywords({ skillsUsed: ["TypeScript", " TypeScript\n ", "React"] }), ["TypeScript", "React"]);
  assert.deepStrictEqual(experienceLinks({ gitHubLink: "https://github.com/example/repo", liveLink: "javascript:alert(1)", videoLink: undefined }), {
    repository: Option.some("https://github.com/example/repo"),
    live: Option.none(),
    video: Option.none(),
  });
});

it("normalizes authored layout whitespace before publishing snippet metadata", () => {
  const identity = experiencePageIdentity({
    experience: {
      ...sampleExperience,
      role: "  Full-Stack\nDeveloper  ",
      company: "Sample\tCo",
      txt: "Built things\n\nwith\t care.  ",
      type: "e",
    },
    ...testLocalizer("en"),
  });

  assert.strictEqual(identity.title, "Full-Stack Developer at Sample Co");
  assert.strictEqual(identity.description, "Built things with care.");
});

it("localizes title and description for Polish", () => {
  const en = experiencePageIdentity({ experience: sampleExperience, ...testLocalizer("en") });
  const pl = experiencePageIdentity({ experience: sampleExperience, ...testLocalizer("pl") });

  // Same canonical/path regardless of language
  assert.strictEqual(en.canonical, pl.canonical);
  assert.strictEqual(en.path, pl.path);
  assert.strictEqual(en.markdownPath, pl.markdownPath);
  // Localized title differs
  assert.notStrictEqual(en.title, pl.title);
  // Description is excerpted to the meta length cap
  assert.strictEqual(pl.description.length <= META_DESCRIPTION_LENGTH, true);
});

it("resolves screenshot facts when an image is published", () => {
  const withShot = experiencePageIdentity({ experience: sampleExperience, ...testLocalizer("en") });
  assert.deepStrictEqual(Option.getOrThrow(withShot.screenshot), {
    src: "https://www.remiforge.dev/images/01-a.webp",
    mime: "image/webp",
    width: 1600,
    height: 900,
  });

  const withoutShot = experiencePageIdentity({
    experience: { ...sampleExperience, imageName: "" },
    ...testLocalizer("en"),
  });
  assert.deepStrictEqual(withoutShot.screenshot, Option.none());
});

it("experienceScreenshot resolves verified WebP facts and ignores an unpublished image", () => {
  const published = {
    src: "https://www.remiforge.dev/images/01-a.webp",
    mime: "image/webp",
    width: SCREENSHOT_WIDTH,
    height: SCREENSHOT_HEIGHT,
  } as const;

  assert.deepStrictEqual(experienceScreenshot("01"), Option.some(published));
  // The name is trimmed, so stray formatting whitespace still resolves the file the UI renders
  assert.deepStrictEqual(experienceScreenshot(" 01 "), Option.some(published));
  // An empty or whitespace-only name means the page publishes no screenshot
  assert.deepStrictEqual(experienceScreenshot(""), Option.none());
  assert.deepStrictEqual(experienceScreenshot("   "), Option.none());
  // The name is one path segment, so a hostile value cannot escape /images/
  assert.strictEqual(Option.getOrThrow(experienceScreenshot("../secret")).src, "https://www.remiforge.dev/images/..%2Fsecret-a.webp");
});

it("encodes slugs consistently in path, canonical and markdownPath", () => {
  const identity = experiencePageIdentity({ experience: { ...sampleExperience, slug: "role (senior) & more" }, ...testLocalizer("en") });
  const encoded = "/role%20%28senior%29%20%26%20more";

  assert.strictEqual(identity.path, encoded);
  assert.strictEqual(identity.canonical, `https://www.remiforge.dev${encoded}`);
  assert.strictEqual(identity.markdownPath, `${encoded}.md`);
});
