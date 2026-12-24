import { assert, it } from "@effect/vitest";
import { Array, Record, Schema, String } from "effect";
import { SOCIAL_IMAGE_SIZE } from "@/domain/site";
import { experiencePageAddress } from "@/domain/experience-address";
import { excerpt } from "../helpers";
import { experienceImagePath, experienceSocialImage, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "../images";
import { experienceListing, experiencePageProjection, experiencePageReference } from "../page-projection";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { sampleEmployment, samplePortfolio as sampleExperience } from "@/testing/fixtures";
import experienceEn from "@/assets/data/en/experience.json";
import experiencePl from "@/assets/data/pl/experience.json";
import { ExperienceList } from "../models";
import type { Localizer } from "@/domain/models";
import type { Experience } from "../models";

await initializeTranslations();

const project = (experience: Experience, localizer: Localizer) =>
  experiencePageProjection(experience, localizer, experiencePageReference(experience, localizer, experiencePageAddress(experience.slug)));

const list = (experience: Experience) => {
  const localizer = testLocalizer("en");
  return experienceListing(experience, experiencePageReference(experience, localizer, experiencePageAddress(experience.slug)));
};

it("normalizes authored layout whitespace before publishing snippet metadata", () => {
  const projection = project(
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

it("renders localized headlines and image alternative text with typed message holes", () => {
  const employment = { ...sampleEmployment, role: "Full-Stack Developer", company: "Sample Co" };
  const portfolio = { ...sampleExperience, role: "Wordle Overdrive" };
  const cases = [
    {
      localizer: SOURCE_LOCALIZER,
      employmentTitle: "Full-Stack Developer at Sample Co",
      employmentAlt: "Screenshot of Full-Stack Developer at Sample Co",
      portfolioTitle: "Portfolio project: Wordle Overdrive",
      portfolioAlt: "Screenshot of Portfolio project: Wordle Overdrive",
    },
    {
      localizer: testLocalizer("pl"),
      employmentTitle: "Full-Stack Developer w Sample Co",
      employmentAlt: "Zrzut ekranu przedstawiający Full-Stack Developer w Sample Co",
      portfolioTitle: "Projekt osobisty: Wordle Overdrive",
      portfolioAlt: "Zrzut ekranu przedstawiający Projekt osobisty: Wordle Overdrive",
    },
  ] as const;

  for (const { localizer, employmentTitle, employmentAlt, portfolioTitle, portfolioAlt } of cases) {
    const employmentProjection = project(employment, localizer);
    const portfolioProjection = project(portfolio, localizer);

    assert.strictEqual(employmentProjection.title, employmentTitle);
    assert.strictEqual(employmentProjection.imageAlt, employmentAlt);
    assert.strictEqual(portfolioProjection.title, portfolioTitle);
    assert.strictEqual(portfolioProjection.imageAlt, portfolioAlt);
  }
});

it("projects only unambiguous employment labels into ISO machine dates", () => {
  const localizer = testLocalizer("en");
  for (const [year, startDate, endDate] of [
    ["Mar 2026", "2026-03", undefined],
    ["2005", "2005", undefined],
    ["2005 — 2007", "2005", "2007"],
    ["Mar 2025 — Apr 2026", "2025-03", "2026-04"],
    ["2008, 2009", undefined, undefined],
    ["Too Long", undefined, undefined],
    ["Mar 2026 — Bad 2027", undefined, undefined],
    ["2007 — 2005", undefined, undefined],
  ] as const) {
    const projection = project({ ...sampleExperience, kind: "employment", year }, localizer);

    assert.strictEqual(projection.startDate, startDate, year);
    assert.strictEqual(projection.endDate, endDate, year);
  }

  const portfolio = project({ ...sampleExperience, kind: "portfolio", year: "Mar 2026" }, localizer);
  assert.isUndefined(portfolio.startDate);
  assert.isUndefined(portfolio.endDate);
});

it("projects the same employment dates from every authored English and Polish label", () => {
  const english = Schema.decodeUnknownSync(ExperienceList)(experienceEn);
  const polish = Schema.decodeUnknownSync(ExperienceList)(experiencePl);
  const polishBySlug = Record.fromEntries(Array.map(polish, (experience) => [experience.slug, experience] as const));
  let datedEmployments = 0;

  for (const experience of english) {
    if (experience.kind !== "employment") continue;
    const translated = polishBySlug[experience.slug];
    assert.isDefined(translated, experience.slug);

    const source = project(experience, testLocalizer("en"));
    const localized = project(translated, testLocalizer("pl"));
    assert.strictEqual(localized.startDate, source.startDate, `${experience.slug} startDate`);
    assert.strictEqual(localized.endDate, source.endDate, `${experience.slug} endDate`);
    if (source.startDate !== undefined) datedEmployments++;
  }

  assert.isAbove(datedEmployments, 0, "the parity check includes authored month labels");
});

it("keeps the route-owned address in complete and listing Experience projections", () => {
  const address = {
    ...experiencePageAddress(sampleExperience.slug),
    canonical: "https://www.remiforge.dev/alternate-role",
    twinUrl: "https://www.remiforge.dev/alternate-role.md",
  };
  const localizer = testLocalizer("en");
  const reference = experiencePageReference(sampleExperience, localizer, address);
  const projection = experiencePageProjection(sampleExperience, localizer, reference);
  const listing = experienceListing(sampleExperience, reference);

  for (const projected of [projection, listing]) {
    assert.strictEqual(projected.canonical, address.canonical);
    assert.strictEqual(projected.twinUrl, address.twinUrl);
  }
});

it("image projections share one encoded path segment and their published dimensions", () => {
  const screenshotFor = (imageName: string) => project({ ...sampleExperience, imageName }, testLocalizer("en")).screenshot;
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

it("experience listings summarize with the whole first sentence, not the SERP snippet", () => {
  const experience = {
    ...sampleExperience,
    year: "2026",
    txt: "Built the platform end to end with care. A second sentence long enough that the one-hundred-and-sixty character snippet budget would otherwise continue past the first sentence.",
  };
  const { summary } = list(experience);

  assert.strictEqual(summary, "Built the platform end to end with care. (2026)");
  assert.notStrictEqual(project(experience, testLocalizer("en")).description, String.replace(summary, " (2026)", ""));
});

it("experience listings never split a sentence at a product name or version", () => {
  const experience = { ...sampleExperience, year: "2008", txt: "Engineered an ASP.NET 2.0 portal. Later details stay out." };

  assert.strictEqual(list(experience).summary, "Engineered an ASP.NET 2.0 portal. (2008)");
});

it("experience listings word-bound over-long punctuated and unpunctuated first sentences", () => {
  const prefix = `Built ${String.repeat("the ", 100)}end`;

  for (const text of [`${prefix}. Later details stay out.`, `${prefix} without any terminator`]) {
    const { summary } = list({ ...sampleExperience, year: "2026", txt: text });

    assert.strictEqual(summary, `${excerpt(text, 320)} (2026)`);
    assert.match(summary, /… \(2026\)$/);
  }
});
