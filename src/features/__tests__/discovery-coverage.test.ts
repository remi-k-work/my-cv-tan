import { existsSync } from "node:fs";
import { assert, it } from "@effect/vitest";
import { Schema } from "effect";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { absoluteUrl } from "@/domain/urls";
import { STATIC_PAGE_PATHS, staticPageAddress } from "@/domain/pages";
import { experiencePageAddress } from "@/domain/experience-address";
import { SITE_URL } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { pageHead } from "@/features/document-head/domain/page-head";
import { localizedHeads } from "@/features/document-head/services/localized-heads";
import { routeMatchState } from "@/features/document-head/domain/route-matches";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { experienceScreenshots, experienceSocialImage } from "@/features/experience/domain/images";
import { ExperienceList } from "@/features/experience/domain/models";
import experienceEn from "@/assets/data/en/experience.json";
import { sampleEmployment } from "@/testing/fixtures";

// A static file a head can point at; routes and machine documents have no asset extension
const HEAD_ASSET = /\.(?:ico|svg|jpe?g|png|webp|avif)$/i;

const occurrences = (document: string, fragment: string) => document.split(fragment).length - 1;

it("every advertised download is published by the sitemap, the AI index and the education twin alike", () => {
  const catalog = discoveryCatalog([]);
  const sitemap = buildSitemapXml(catalog);
  const index = buildAiIndex(catalog);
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
  const catalog = discoveryCatalog(experiences);
  const sitemap = buildSitemapXml(catalog);
  const index = buildAiIndex(catalog);
  const home = twinDocument(buildHomeTwin(catalog));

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

it("every static asset the Document head references is published", () => {
  const heads = [
    localizedHeads(SOURCE_LOCALIZER).root(routeMatchState([{ loaderData: { language: "en" }, status: "success" }])),
    pageHead(SOURCE_LOCALIZER)({ type: "overview", experienceList: [], address: staticPageAddress("/") }),
    pageHead(SOURCE_LOCALIZER)({ type: "education", educationList: [], address: staticPageAddress("/education") }),
    pageHead(SOURCE_LOCALIZER)({ type: "contact", address: staticPageAddress("/contact") }),
    pageHead(SOURCE_LOCALIZER)({
      type: "experience",
      experience: sampleEmployment,
      address: experiencePageAddress(sampleEmployment.slug),
    }),
  ];

  // Read the asset URLs from the heads themselves, so a moved or renamed asset cannot drift from this check
  const assetPath = (value: string) => {
    if (!value.startsWith("/") && !value.startsWith("http")) return undefined;
    const { pathname } = new URL(value, SITE_URL);
    return HEAD_ASSET.test(pathname) ? pathname : undefined;
  };
  const referenced = new Set(
    heads
      .flatMap((head) => [...head.links.map(({ href }) => href), ...head.meta.flatMap((tag) => ("content" in tag ? [tag.content] : []))])
      .map(assetPath)
      .filter((path): path is string => path !== undefined)
  );

  assert.isAbove(referenced.size, 0, "the Document head must reference at least one published asset");
  for (const path of referenced) assert.isTrue(existsSync(new URL(`../../../public${path}`, import.meta.url)), `${path} must be published`);
});
