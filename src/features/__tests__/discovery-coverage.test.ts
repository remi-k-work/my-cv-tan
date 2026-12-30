import { existsSync } from "node:fs";
import { assert, it } from "@effect/vitest";
import { Array, HashSet, Schema, String, pipe } from "effect";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { staticPageAddress } from "@/domain/pages";
import { STATIC_PAGE_PATHS } from "@/domain/page-paths";
import { experiencePageAddress } from "@/domain/experience-address";
import { absoluteUrl, encodeUrlPath } from "@/domain/urls";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { experienceScreenshotUrls, experienceSocialImage } from "@/features/experience/domain/images";
import { ExperienceList } from "@/features/experience/domain/models";
import experienceEn from "@/assets/data/en/experience.json";

// Counts every occurrence of a literal fragment; a document without it counts as zero
const occurrences = (document: string, fragment: string) => Array.length(String.split(document, fragment)) - 1;

// Collects the first capture group of every match of a global pattern
const capturesOf = (document: string, pattern: RegExp) =>
  pipe(
    String.matchAll(document, pattern),
    Array.fromIterable,
    Array.map(([, capture]) => capture)
  );

// The detail surfaces link every Experience Twin but never a Static page's own Twin
const detailTwinsIn = (document: string, pageTwinUrls: HashSet.HashSet<string>) =>
  HashSet.filter(HashSet.fromIterable(capturesOf(document, /\]\((https:\/\/[^)\s]+\.md)\)/g)), (url) => !HashSet.has(pageTwinUrls, url));

it("every advertised download is published by the sitemap, the AI index and the education twin alike", () => {
  const catalog = discoveryCatalog([]);
  const sitemap = buildSitemapXml(catalog);
  const index = buildAiIndex(catalog);
  const twin = twinDocument(buildEducationTwin([]));

  assert.strictEqual(Array.length(catalog.documents), Array.length(DOWNLOADABLE_DOCUMENTS));
  for (const document of DOWNLOADABLE_DOCUMENTS) {
    const url = absoluteUrl(encodeUrlPath(document.path));

    assert.isTrue(existsSync(new URL(`../../../public${document.path}`, import.meta.url)), `${document.path} must be published`);
    assert.include(sitemap, `<loc>${url}</loc>`);
    assert.include(index, `](${url})`);
    assert.include(twin, `](${url})`);
  }
});

it("every authored experience reaches the sitemap, the AI index and the home twin exactly once", () => {
  const experiences = Schema.decodeUnknownSync(ExperienceList)(experienceEn);
  const catalog = discoveryCatalog(experiences);
  const sitemap = buildSitemapXml(catalog);
  const index = buildAiIndex(catalog);
  const home = twinDocument(buildHomeTwin(catalog));

  const expectedCanonicals = HashSet.fromIterable(Array.map(experiences, (experience) => experiencePageAddress(experience.slug).canonical));
  const expectedTwins = HashSet.fromIterable(Array.map(experiences, (experience) => experiencePageAddress(experience.slug).twinUrl));
  assert.strictEqual(HashSet.size(expectedCanonicals), Array.length(experiences), "the authored experiences have duplicate canonical URLs");
  assert.strictEqual(HashSet.size(expectedTwins), Array.length(experiences), "the authored experiences have duplicate twin URLs");

  const sitemapLocations = capturesOf(sitemap, /<loc>([^<]+)<\/loc>/g);
  const nonExperienceLocations = HashSet.fromIterable([
    ...Array.map(STATIC_PAGE_PATHS, (path) => staticPageAddress(path).canonical),
    ...Array.map(catalog.documents, ({ canonical }) => canonical),
  ]);
  assert.deepStrictEqual(HashSet.difference(HashSet.fromIterable(sitemapLocations), nonExperienceLocations), expectedCanonicals);
  for (const canonical of expectedCanonicals) assert.strictEqual(occurrences(sitemap, `<loc>${canonical}</loc>`), 1, canonical);

  for (const { imageName } of experiences) {
    for (const src of [...experienceScreenshotUrls(imageName), experienceSocialImage(imageName).src]) {
      const path = new URL(src).pathname;
      assert.isTrue(existsSync(new URL(`../../../public${path}`, import.meta.url)), `${path} must be published`);
    }
  }
  const expectedImages = HashSet.fromIterable(Array.flatMap(experiences, ({ imageName }) => experienceScreenshotUrls(imageName)));
  const sitemapImages = HashSet.fromIterable(capturesOf(sitemap, /<image:loc>([^<]+)<\/image:loc>/g));
  assert.deepStrictEqual(sitemapImages, expectedImages);

  const pageTwinUrls = HashSet.fromIterable(Array.map(STATIC_PAGE_PATHS, (path) => staticPageAddress(path).twinUrl));
  assert.deepStrictEqual(detailTwinsIn(index, pageTwinUrls), expectedTwins);
  assert.deepStrictEqual(detailTwinsIn(home, pageTwinUrls), expectedTwins);
  for (const twinUrl of expectedTwins) {
    assert.strictEqual(occurrences(index, `](${twinUrl})`), 1, twinUrl);
    assert.strictEqual(occurrences(home, `](${twinUrl})`), 1, twinUrl);
  }
});
