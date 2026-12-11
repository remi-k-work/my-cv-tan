import { existsSync } from "node:fs";
import { assert, it } from "@effect/vitest";
import { Schema } from "effect";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { absoluteUrl } from "@/domain/urls";
import { STATIC_PAGE_PATHS, staticPageAddress } from "@/domain/pages";
import { experiencePageAddress } from "@/domain/experience-address";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { experienceScreenshots, experienceSocialImage } from "@/features/experience/domain/images";
import { ExperienceList } from "@/features/experience/domain/models";
import experienceEn from "@/assets/data/en/experience.json";

const occurrences = (document: string, fragment: string) => document.split(fragment).length - 1;

it("every advertised download is published by the sitemap, the AI index and the education twin alike", () => {
  const sitemap = buildSitemapXml([]);
  const index = buildAiIndex([]);
  const twin = twinDocument(buildEducationTwin([]));

  for (const document of DOWNLOADABLE_DOCUMENTS) {
    const url = absoluteUrl(document.path);

    assert.isTrue(existsSync(new URL(`../../../public${document.path}`, import.meta.url)), `${document.path} must be published`);
    assert.include(sitemap, `<loc>${url}</loc>`);
    assert.include(index, `](${url})`);
    assert.include(twin, `](${url})`);
  }
});

it("every authored experience reaches the sitemap, the AI index and the home twin exactly once", () => {
  const experiences = Schema.decodeUnknownSync(ExperienceList)(experienceEn);
  const sitemap = buildSitemapXml(experiences);
  const index = buildAiIndex(experiences);
  const home = twinDocument(buildHomeTwin(experiences));

  const expectedCanonicals = new Set(experiences.map((experience) => experiencePageAddress(experience.slug).canonical));
  const expectedTwins = new Set(experiences.map((experience) => experiencePageAddress(experience.slug).twinUrl));
  assert.strictEqual(expectedCanonicals.size, experiences.length, "the authored experiences have duplicate canonical URLs");
  assert.strictEqual(expectedTwins.size, experiences.length, "the authored experiences have duplicate twin URLs");

  const sitemapLocations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]!);
  const nonExperienceLocations = new Set([
    ...STATIC_PAGE_PATHS.map((path) => staticPageAddress(path).canonical),
    ...DOWNLOADABLE_DOCUMENTS.map(({ path }) => absoluteUrl(path)),
  ]);
  assert.deepStrictEqual(new Set(sitemapLocations.filter((location) => !nonExperienceLocations.has(location))), expectedCanonicals);
  for (const canonical of expectedCanonicals) assert.strictEqual(occurrences(sitemap, `<loc>${canonical}</loc>`), 1, canonical);

  for (const { imageName } of experiences) {
    for (const { src } of [...experienceScreenshots(imageName), experienceSocialImage(imageName)]) {
      const path = new URL(src).pathname;
      assert.isTrue(existsSync(new URL(`../../../public${path}`, import.meta.url)), `${path} must be published`);
    }
  }
  const expectedImages = new Set(experiences.flatMap(({ imageName }) => experienceScreenshots(imageName).map(({ src }) => src)));
  const sitemapImages = new Set(Array.from(sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g), (match) => match[1]!));
  assert.deepStrictEqual(sitemapImages, expectedImages);

  const pageTwinUrls = new Set(STATIC_PAGE_PATHS.map((path) => staticPageAddress(path).twinUrl));
  const detailTwinsIn = (document: string) =>
    new Set(Array.from(document.matchAll(/\]\((https:\/\/[^)\s]+\.md)\)/g), (match) => match[1]!).filter((url) => !pageTwinUrls.has(url)));
  assert.deepStrictEqual(detailTwinsIn(index), expectedTwins);
  assert.deepStrictEqual(detailTwinsIn(home), expectedTwins);
  for (const twinUrl of expectedTwins) {
    assert.strictEqual(occurrences(index, `](${twinUrl})`), 1, twinUrl);
    assert.strictEqual(occurrences(home, `](${twinUrl})`), 1, twinUrl);
  }
});
