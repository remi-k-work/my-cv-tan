import { assert, it } from "@effect/vitest";
import { existsSync } from "node:fs";
import { Schema } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-heads";
import { STATIC_PAGES, STATIC_PAGE_PATHS, staticPage, staticPageAddress } from "@/domain/pages";
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { BRANDED_TITLE } from "@/domain/site";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { absoluteUrl } from "@/domain/urls";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { negotiatedHtmlHeaders } from "@/lib/http/headers";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static";
import { buildExperienceTwin } from "@/features/twins/domain/experience";
import { twinDocument } from "@/features/twins/domain/document";
import { escapeMdInline } from "@/domain/markdown";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { graphOf, headTitle, metaContent } from "@/testing/head";
import { experiencePageAddress, experiencePageIdentity, experiencePageReference } from "@/features/experience/domain/page-identity";
import { experienceImageAlt, experienceScreenshots, experienceSocialImage } from "@/features/experience/domain/images";
import { ExperienceList } from "@/features/experience/domain/models";
import experienceEn from "@/assets/data/en/experience.json";

await initializeTranslations();

it("the head, Structured-data graph, Twin and visible detail heading share one Page identity", () => {
  const language = "pl";
  const identity = experiencePageIdentity(sampleEmployment, testLocalizer(language));
  const source = experiencePageIdentity(sampleEmployment, SOURCE_LOCALIZER);
  const address = experiencePageAddress(sampleEmployment.slug);
  const head = experienceHead({ experience: sampleEmployment, ...testLocalizer(language) });
  const sourceHead = experienceHead({ experience: sampleEmployment, ...SOURCE_LOCALIZER });
  const graph = graphOf(head);
  const webPage = graph.find((node) => node["@type"] === "WebPage");
  const twin = twinDocument(buildExperienceTwin(source));
  const socialTitle = metaContent(head, "property", "og:title");
  const sourceSocialTitle = metaContent(sourceHead, "property", "og:title");
  const twinHeading = /^# (.+)$/m.exec(twin)?.[1];

  assert.strictEqual(webPage?.["name"], socialTitle);
  assert.notStrictEqual(socialTitle, sourceSocialTitle, "the fixture must distinguish negotiated HTML from its English Twin");
  assert.strictEqual(twinHeading, escapeMdInline(sourceSocialTitle ?? ""));
  assert.strictEqual(metaContent(head, "name", "description"), identity.description);
  assert.strictEqual(webPage?.["description"], identity.description);
  assert.include(twin, `description: ${JSON.stringify(source.description)}`);
  assert.strictEqual(negotiatedHtmlHeaders(identity.language, INDEXABLE_ROBOTS)["Content-Language"], identity.language);
  assert.strictEqual(webPage?.["inLanguage"], identity.language);
  assert.include(twin, `lang: ${JSON.stringify(SOURCE_LANGUAGE)}`);
  assert.strictEqual(identity.twinUrl, address.twinUrl);
  assert.strictEqual(head.links?.find(({ rel }) => rel === "canonical")?.href, identity.canonical);
  assert.strictEqual(metaContent(head, "property", "og:url"), identity.canonical);
  assert.strictEqual(webPage?.["url"], identity.canonical);
  assert.include(twin, `canonical: ${JSON.stringify(identity.canonical)}`);
  assert.include(twin, `[Canonical HTML](${identity.canonical})`);
  const renderedHeader = renderToStaticMarkup(createElement(ExperienceHeader, { experience: sampleEmployment, heading: identity.title, headingLevel: 1 }));
  assert.include(renderedHeader, `<h1 class="text-xl">${socialTitle}</h1>`);
  const primaryImage = webPage?.["primaryImageOfPage"] as { readonly url?: string; readonly caption?: string } | undefined;
  assert.strictEqual(primaryImage?.url, identity.screenshot.src);
  assert.strictEqual(primaryImage?.caption, experienceImageAlt(identity.title, testTranslate(language)));
  assert.strictEqual(metaContent(head, "property", "og:image"), experienceSocialImage(sampleEmployment.imageName).src);
  assert.strictEqual(metaContent(head, "property", "og:image:alt"), experienceImageAlt(identity.title, testTranslate(language)));
  assert.strictEqual(metaContent(head, "name", "twitter:image"), experienceSocialImage(sampleEmployment.imageName).src);
  assert.strictEqual(metaContent(head, "name", "twitter:image:alt"), experienceImageAlt(identity.title, testTranslate(language)));
  assert.include(twin, `image: ${JSON.stringify(source.screenshot.src)}`);
  assert.include(twin, `image_alt: ${JSON.stringify(experienceImageAlt(source.title, SOURCE_LOCALIZER.translate))}`);
  assert.include(twin, `repository: "https://github.com/example/repo"`);
  assert.include(JSON.stringify(webPage?.relatedLink), "https://github.com/example/repo");
  const sitemapEntry = buildSitemapXml([sampleEmployment]).split(`<loc>${identity.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
  assert.notStrictEqual(sitemapEntry, "");
  assert.include(sitemapEntry, `<image:loc>${identity.screenshot.src}</image:loc>`);
  const index = buildAiIndex([sampleEmployment]);
  assert.include(index, `](${absoluteUrl(identity.twinPath)})`);
  assert.include(index, `[HTML](${identity.canonical})`);
});

it("each Static page's head, Structured-data graph and English Twin publish one canonical, description and language", () => {
  const language = "pl";
  const pages = [
    { path: "/", head: homeHead, twin: buildHomeTwin },
    { path: "/education", head: educationHead, twin: buildEducationTwin },
    { path: "/contact", head: contactHead, twin: buildContactTwin },
  ] as const;
  const sitemap = buildSitemapXml([]);
  const index = buildAiIndex([]);

  for (const { path, head: buildHead, twin: buildTwin } of pages) {
    const copy = staticPage(path, testLocalizer(language));
    const source = staticPage(path, SOURCE_LOCALIZER);
    const address = staticPageAddress(path);
    const head = buildHead({ experienceList: [], educationList: [], ...testLocalizer(language) });
    const sourceHead = buildHead({ experienceList: [], educationList: [], ...testLocalizer(SOURCE_LANGUAGE) });
    const twin = twinDocument(buildTwin([]));
    const graph = graphOf(head);
    const socialTitle = metaContent(head, "property", "og:title");
    const sourceSocialTitle = metaContent(sourceHead, "property", "og:title");
    const twinHeading = /^# (.+)$/m.exec(twin)?.[1];
    const pageNode = graph.find(
      (node) => node["url"] === copy.canonical && ["ProfilePage", "CollectionPage", "ContactPage"].some((type) => node["@type"] === type)
    );
    const canonical = head.links?.find(({ rel }) => rel === "canonical")?.href;

    assert.strictEqual(canonical, copy.canonical, `${path} canonical`);
    assert.strictEqual(copy.twinUrl, address.twinUrl, `${path} twin URL`);
    assert.strictEqual(address.twinPath, STATIC_PAGES[path].twinPath, `${path} authored twin path`);
    assert.strictEqual(metaContent(head, "property", "og:url"), copy.canonical, `${path} og:url`);
    assert.include(twin, `canonical: ${JSON.stringify(source.canonical)}`, `${path} twin canonical`);
    assert.include(twin, `[Canonical HTML](${source.canonical})`, `${path} twin source link`);

    assert.strictEqual(metaContent(head, "name", "description"), copy.description, `${path} description`);
    assert.include(twin, `description: ${JSON.stringify(source.description)}`, `${path} twin description`);
    assert.isDefined(socialTitle, `${path} social title`);
    assert.isDefined(sourceSocialTitle, `${path} English social title`);
    assert.isDefined(pageNode, `${path} JSON-LD page node`);
    assert.strictEqual(pageNode?.["name"], socialTitle, `${path} JSON-LD title`);
    assert.strictEqual(pageNode?.["description"], metaContent(head, "name", "description"), `${path} JSON-LD description`);
    assert.strictEqual(pageNode?.["inLanguage"], language, `${path} JSON-LD language`);
    assert.strictEqual(negotiatedHtmlHeaders(language, INDEXABLE_ROBOTS)["Content-Language"], language, `${path} HTTP language`);
    assert.include(twin, `lang: ${JSON.stringify(SOURCE_LANGUAGE)}`, `${path} twin language`);
    const sitemapEntry = sitemap.split(`<loc>${copy.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
    assert.notStrictEqual(sitemapEntry, "", `${path} sitemap entry`);
    assert.notInclude(sitemapEntry, "<image:loc>", `${path} social card is not a page-content sitemap image`);
    const sourceTwin = absoluteUrl(STATIC_PAGES[path].twinPath);
    const indexEntry = index.split("\n").find((line) => line.includes(`](${sourceTwin})`));
    assert.isDefined(indexEntry, `${path} AI index entry`);
    assert.include(indexEntry ?? "", `[HTML](${copy.canonical})`, `${path} AI index canonical`);
    assert.include(indexEntry ?? "", STATIC_PAGES[path].indexSummary, `${path} AI index summary`);
    assert.strictEqual(headTitle(head), BRANDED_TITLE(socialTitle ?? ""));
    assert.include(twin, `title: ${JSON.stringify(BRANDED_TITLE(sourceSocialTitle ?? ""))}`);
    // Every page advertises the single English Twin, whatever language the head serves.
    const markdownLink = head.links.find(({ rel, type }) => rel === "alternate" && type === "text/markdown");
    assert.strictEqual(markdownLink?.href, absoluteUrl(STATIC_PAGES[path].twinPath));
    assert.strictEqual(copy.title, testTranslate(language)(STATIC_PAGES[path].title), `${path} identity title`);
    assert.strictEqual(twinHeading, escapeMdInline(sourceSocialTitle ?? ""), `${path} twin H1`);
  }
});

it("every advertised download is published by the sitemap, the AI index and the education twin alike", () => {
  const sitemap = buildSitemapXml([]);
  const index = buildAiIndex([]);
  const twin = twinDocument(buildEducationTwin([]));

  for (const document of DOWNLOADABLE_DOCUMENTS) {
    const url = absoluteUrl(document.path);

    assert.include(sitemap, `<loc>${url}</loc>`);
    // The AI index renders it as a Markdown link under "Optional", the shared download list
    assert.include(index, `](${url})`);
    // The education twin renders the same list under its "Documents" section
    assert.include(twin, `](${url})`);
  }
});

it("every authored experience reaches the sitemap, the AI index and the home twin exactly once", () => {
  const experiences = Schema.decodeUnknownSync(ExperienceList)(experienceEn);
  const sitemap = buildSitemapXml(experiences);
  const index = buildAiIndex(experiences);
  const home = twinDocument(buildHomeTwin(experiences));

  const expectedCanonicals = new Set(experiences.map((experience) => experiencePageReference(experience, SOURCE_LOCALIZER).canonical));
  const expectedTwins = new Set(experiences.map((experience) => absoluteUrl(experiencePageReference(experience, SOURCE_LOCALIZER).twinPath)));
  assert.strictEqual(expectedCanonicals.size, experiences.length, "the authored experiences have duplicate canonical URLs");
  assert.strictEqual(expectedTwins.size, experiences.length, "the authored experiences have duplicate twin URLs");
  const sitemapLocations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]!);
  const nonExperienceLocations = new Set([
    ...STATIC_PAGE_PATHS.map((path) => absoluteUrl(path)),
    ...DOWNLOADABLE_DOCUMENTS.map(({ path }) => absoluteUrl(path)),
  ]);
  assert.deepStrictEqual(new Set(sitemapLocations.filter((location) => !nonExperienceLocations.has(location))), expectedCanonicals);
  for (const { imageName } of experiences) {
    for (const { src } of [...experienceScreenshots(imageName), experienceSocialImage(imageName)]) {
      const path = new URL(src).pathname;
      assert.isTrue(existsSync(new URL(`../../../public${path}`, import.meta.url)), `${path} must be published`);
    }
  }
  const expectedImages = new Set(experiences.flatMap(({ imageName }) => experienceScreenshots(imageName).map(({ src }) => src)));
  const sitemapImages = new Set(Array.from(sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g), (match) => match[1]!));
  assert.deepStrictEqual(sitemapImages, expectedImages);
  const pageTwinUrls = new Set(STATIC_PAGE_PATHS.map((path) => absoluteUrl(STATIC_PAGES[path].twinPath)));
  const detailTwinsIn = (document: string) =>
    new Set(Array.from(document.matchAll(/\]\((https:\/\/[^)\s]+\.md)\)/g), (match) => match[1]!).filter((url) => !pageTwinUrls.has(url)));
  assert.deepStrictEqual(detailTwinsIn(index), expectedTwins);
  assert.deepStrictEqual(detailTwinsIn(home), expectedTwins);
});
