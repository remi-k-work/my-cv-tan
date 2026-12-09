import { assert, it } from "@effect/vitest";
import { existsSync } from "node:fs";
import { Schema } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { pageHead } from "@/features/document-head/domain/page-heads";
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
import { experiencePageAddress, experiencePageProjection, experienceListing, experiencePageReference } from "@/features/experience/domain/page-identity";
import { experienceImageAlt, experienceScreenshots, experienceSocialImage } from "@/features/experience/domain/images";
import { ExperienceList } from "@/features/experience/domain/models";
import type { Localizer } from "@/domain/models";
import experienceEn from "@/assets/data/en/experience.json";

await initializeTranslations();

it("the head, Structured-data graph, Twin and visible detail heading share one Page identity", () => {
  const language = "pl";
  const projection = experiencePageProjection(sampleEmployment, testLocalizer(language));
  const source = experiencePageProjection(sampleEmployment, SOURCE_LOCALIZER);
  const address = experiencePageAddress(sampleEmployment.slug);
  const reference = experiencePageReference(sampleEmployment, SOURCE_LOCALIZER);
  const head = pageHead({ type: "experience", experience: sampleEmployment, ...testLocalizer(language) });
  const sourceHead = pageHead({ type: "experience", experience: sampleEmployment, ...SOURCE_LOCALIZER });
  const graph = graphOf(head);
  const webPage = graph.find((node) => node["@type"] === "WebPage");
  const twin = twinDocument(buildExperienceTwin(source));
  const socialTitle = metaContent(head, "property", "og:title");
  const sourceSocialTitle = metaContent(sourceHead, "property", "og:title");
  const twinHeading = /^# (.+)$/m.exec(twin)?.[1];

  assert.strictEqual(webPage?.["name"], socialTitle);
  assert.notStrictEqual(socialTitle, sourceSocialTitle, "the fixture must distinguish negotiated HTML from its English Twin");
  assert.strictEqual(twinHeading, escapeMdInline(sourceSocialTitle ?? ""));
  assert.strictEqual(metaContent(head, "name", "description"), projection.description);
  assert.strictEqual(webPage?.["description"], projection.description);
  assert.include(twin, `description: ${JSON.stringify(source.description)}`);
  assert.strictEqual(negotiatedHtmlHeaders(projection.language, INDEXABLE_ROBOTS)["Content-Language"], projection.language);
  assert.strictEqual(webPage?.["inLanguage"], projection.language);
  assert.include(twin, `lang: ${JSON.stringify(SOURCE_LANGUAGE)}`);
  assert.strictEqual(projection.path, address.path);
  assert.strictEqual(projection.canonical, address.canonical);
  assert.strictEqual(projection.twinPath, address.twinPath);
  assert.strictEqual(projection.twinUrl, address.twinUrl);
  assert.deepStrictEqual(
    { path: reference.path, canonical: reference.canonical, twinPath: reference.twinPath, twinUrl: reference.twinUrl },
    address,
    "the source reference and address publish the same facts"
  );
  assert.strictEqual(experienceListing(sampleEmployment, SOURCE_LOCALIZER).twinUrl, address.twinUrl);
  assert.strictEqual(head.links?.find(({ rel }) => rel === "canonical")?.href, address.canonical);
  assert.strictEqual(metaContent(head, "property", "og:url"), address.canonical);
  assert.strictEqual(webPage?.["url"], address.canonical);
  assert.strictEqual(head.links?.find(({ rel, type }) => rel === "alternate" && type === "text/markdown")?.href, address.twinUrl);
  assert.deepStrictEqual(
    { path: projection.path, canonical: projection.canonical, twinPath: projection.twinPath, twinUrl: projection.twinUrl },
    { path: source.path, canonical: source.canonical, twinPath: source.twinPath, twinUrl: source.twinUrl },
    "address facts are language-invariant"
  );
  assert.notStrictEqual(projection.title, source.title);
  assert.notStrictEqual(projection.language, source.language);
  assert.include(twin, `canonical: ${JSON.stringify(address.canonical)}`);
  assert.include(twin, `[Canonical HTML](${address.canonical})`);
  const renderedHeader = renderToStaticMarkup(createElement(ExperienceHeader, { experience: sampleEmployment, heading: projection.title, headingLevel: 1 }));
  assert.include(renderedHeader, `<h1 class="text-xl">${socialTitle}</h1>`);
  const primaryImage = webPage?.["primaryImageOfPage"] as { readonly url?: string; readonly caption?: string } | undefined;
  assert.strictEqual(primaryImage?.url, projection.screenshot.src);
  assert.strictEqual(primaryImage?.caption, experienceImageAlt(projection.title, testTranslate(language)));
  assert.strictEqual(metaContent(head, "property", "og:image"), experienceSocialImage(sampleEmployment.imageName).src);
  assert.strictEqual(metaContent(head, "property", "og:image:alt"), experienceImageAlt(projection.title, testTranslate(language)));
  assert.strictEqual(metaContent(head, "name", "twitter:image"), experienceSocialImage(sampleEmployment.imageName).src);
  assert.strictEqual(metaContent(head, "name", "twitter:image:alt"), experienceImageAlt(projection.title, testTranslate(language)));
  assert.include(twin, `image: ${JSON.stringify(source.screenshot.src)}`);
  assert.include(twin, `image_alt: ${JSON.stringify(experienceImageAlt(source.title, SOURCE_LOCALIZER.translate))}`);
  assert.include(twin, `repository: "https://github.com/example/repo"`);
  assert.include(JSON.stringify(webPage?.relatedLink), "https://github.com/example/repo");
  const sitemapEntry = buildSitemapXml([sampleEmployment]).split(`<loc>${address.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
  assert.notStrictEqual(sitemapEntry, "");
  assert.include(sitemapEntry, `<image:loc>${projection.screenshot.src}</image:loc>`);
  const index = buildAiIndex([sampleEmployment]);
  assert.include(index, `](${address.twinUrl})`);
  assert.include(index, `[HTML](${address.canonical})`);
});

it("each Static page's head, Structured-data graph and English Twin publish one canonical, description and language", () => {
  const language = "pl";
  const pages = [
    { path: "/", page: (localizer: Localizer) => pageHead({ type: "overview", experienceList: [], ...localizer }), twin: buildHomeTwin },
    { path: "/education", page: (localizer: Localizer) => pageHead({ type: "education", educationList: [], ...localizer }), twin: buildEducationTwin },
    { path: "/contact", page: (localizer: Localizer) => pageHead({ type: "contact", ...localizer }), twin: buildContactTwin },
  ] as const;
  const sitemap = buildSitemapXml([]);
  const index = buildAiIndex([]);

  // The home page is the one Static page whose authored Twin is /index.md, not the page path plus .md
  assert.strictEqual(staticPageAddress("/").twinPath, "/index.md");

  for (const { path, page, twin: buildTwin } of pages) {
    const copy = staticPage(path, testLocalizer(language));
    const source = staticPage(path, SOURCE_LOCALIZER);
    const address = staticPageAddress(path);
    const head = page(testLocalizer(language));
    const sourceHead = page(testLocalizer(SOURCE_LANGUAGE));
    const twin = twinDocument(buildTwin([]));
    const graph = graphOf(head);
    const socialTitle = metaContent(head, "property", "og:title");
    const sourceSocialTitle = metaContent(sourceHead, "property", "og:title");
    const twinHeading = /^# (.+)$/m.exec(twin)?.[1];
    const pageNode = graph.find(
      (node) => node["url"] === address.canonical && ["ProfilePage", "CollectionPage", "ContactPage"].some((type) => node["@type"] === type)
    );
    const canonical = head.links?.find(({ rel }) => rel === "canonical")?.href;

    assert.strictEqual(canonical, address.canonical, `${path} canonical`);
    assert.strictEqual(copy.path, address.path, `${path} path`);
    assert.strictEqual(copy.canonical, address.canonical, `${path} projection canonical`);
    assert.strictEqual(copy.twinPath, address.twinPath, `${path} twin path`);
    assert.strictEqual(copy.twinUrl, address.twinUrl, `${path} twin URL`);
    assert.strictEqual(address.twinPath, STATIC_PAGES[path].twinPath, `${path} authored twin path`);
    assert.deepStrictEqual(
      { path: copy.path, canonical: copy.canonical, twinPath: copy.twinPath, twinUrl: copy.twinUrl },
      { path: source.path, canonical: source.canonical, twinPath: source.twinPath, twinUrl: source.twinUrl },
      `${path} address facts are language-invariant`
    );
    assert.notStrictEqual(copy.title, source.title, `${path} localized title`);
    assert.notStrictEqual(copy.language, source.language, `${path} localized language`);
    assert.strictEqual(metaContent(head, "property", "og:url"), address.canonical, `${path} og:url`);
    assert.include(twin, `canonical: ${JSON.stringify(address.canonical)}`, `${path} twin canonical`);
    assert.include(twin, `[Canonical HTML](${address.canonical})`, `${path} twin source link`);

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
    const sitemapEntry = sitemap.split(`<loc>${address.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
    assert.notStrictEqual(sitemapEntry, "", `${path} sitemap entry`);
    assert.notInclude(sitemapEntry, "<image:loc>", `${path} social card is not a page-content sitemap image`);
    const indexEntry = index.split("\n").find((line) => line.includes(`](${address.twinUrl})`));
    assert.isDefined(indexEntry, `${path} AI index entry`);
    assert.include(indexEntry ?? "", `[HTML](${address.canonical})`, `${path} AI index canonical`);
    assert.include(indexEntry ?? "", STATIC_PAGES[path].indexSummary, `${path} AI index summary`);
    assert.strictEqual(headTitle(head), BRANDED_TITLE(socialTitle ?? ""));
    assert.include(twin, `title: ${JSON.stringify(BRANDED_TITLE(sourceSocialTitle ?? ""))}`);
    // Every page advertises the single English Twin, whatever language the head serves.
    const markdownLink = head.links.find(({ rel, type }) => rel === "alternate" && type === "text/markdown");
    assert.strictEqual(markdownLink?.href, address.twinUrl);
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
});
