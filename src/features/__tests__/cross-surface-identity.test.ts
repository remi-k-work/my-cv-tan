import { assert, it } from "@effect/vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { pageHead } from "@/features/document-head/domain/page-head";
import { STATIC_PAGES, staticPage, staticPageAddress } from "@/domain/pages";
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE } from "@/domain/site";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { escapeMdInline } from "@/domain/markdown";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { canonicalHref, graphOf, headTitle, metaContent, twinHref } from "@/testing/head";
import { experiencePageAddress } from "@/domain/experience-address";
import { experiencePageProjection } from "@/features/experience/domain/page-projection";
import { experienceImageAlt, experienceSocialImage } from "@/features/experience/domain/images";
import type { Localizer } from "@/domain/models";

await initializeTranslations();

it("the head, Structured-data graph, Twin and visible detail heading share one Page identity", () => {
  const language = "pl";
  const projection = experiencePageProjection(sampleEmployment, testLocalizer(language));
  const source = experiencePageProjection(sampleEmployment, SOURCE_LOCALIZER);
  const address = experiencePageAddress(sampleEmployment.slug);
  const head = pageHead({ type: "experience", experience: sampleEmployment, address }, testLocalizer(language));
  const sourceHead = pageHead({ type: "experience", experience: sampleEmployment, address }, SOURCE_LOCALIZER);
  const graph = graphOf(head);
  const webPage = graph.find((node) => node["@type"] === "WebPage");
  const twin = twinDocument(buildExperienceTwin(sampleEmployment));
  const socialTitle = metaContent(head, "og:title");
  const sourceSocialTitle = metaContent(sourceHead, "og:title");
  const twinHeading = /^# (.+)$/m.exec(twin)?.[1];

  assert.strictEqual(webPage?.["name"], socialTitle);
  assert.notStrictEqual(socialTitle, sourceSocialTitle, "the fixture must distinguish negotiated HTML from its English Twin");
  assert.strictEqual(twinHeading, escapeMdInline(sourceSocialTitle ?? ""));
  assert.strictEqual(metaContent(head, "description"), projection.description);
  assert.strictEqual(webPage?.["description"], projection.description);
  assert.include(twin, `description: ${JSON.stringify(source.description)}`);
  assert.strictEqual(webPage?.["inLanguage"], projection.language);
  assert.include(twin, `lang: ${JSON.stringify(SOURCE_LANGUAGE)}`);
  assert.strictEqual(canonicalHref(head), address.canonical);
  assert.strictEqual(metaContent(head, "og:url"), address.canonical);
  assert.strictEqual(webPage?.["url"], address.canonical);
  assert.strictEqual(twinHref(head), address.twinUrl);
  assert.notStrictEqual(projection.title, source.title);
  assert.notStrictEqual(projection.language, source.language);
  assert.include(twin, `canonical: ${JSON.stringify(address.canonical)}`);
  assert.include(twin, `[Canonical HTML](${address.canonical})`);
  const renderedHeader = renderToStaticMarkup(createElement(ExperienceHeader, { experience: sampleEmployment, heading: projection.title, headingLevel: 1 }));
  assert.include(renderedHeader, `<h1 class="text-xl">${socialTitle}</h1>`);
  const primaryImage = webPage?.["primaryImageOfPage"] as { readonly url?: string; readonly caption?: string } | undefined;
  assert.strictEqual(primaryImage?.url, projection.screenshot.src);
  assert.strictEqual(primaryImage?.caption, experienceImageAlt(projection.title, testTranslate(language)));
  assert.strictEqual(metaContent(head, "og:image"), experienceSocialImage(sampleEmployment.imageName).src);
  assert.strictEqual(metaContent(head, "og:image:alt"), experienceImageAlt(projection.title, testTranslate(language)));
  assert.strictEqual(metaContent(head, "twitter:image"), experienceSocialImage(sampleEmployment.imageName).src);
  assert.strictEqual(metaContent(head, "twitter:image:alt"), experienceImageAlt(projection.title, testTranslate(language)));
  assert.include(twin, `image: ${JSON.stringify(source.screenshot.src)}`);
  assert.include(twin, `image_alt: ${JSON.stringify(experienceImageAlt(source.title, SOURCE_LOCALIZER.translate))}`);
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
    {
      path: "/",
      nodeType: "ProfilePage",
      page: (localizer: Localizer) => pageHead({ type: "overview", experienceList: [], address: staticPageAddress("/") }, localizer),
      twin: buildHomeTwin,
    },
    {
      path: "/education",
      nodeType: "CollectionPage",
      page: (localizer: Localizer) => pageHead({ type: "education", educationList: [], address: staticPageAddress("/education") }, localizer),
      twin: buildEducationTwin,
    },
    {
      path: "/contact",
      nodeType: "ContactPage",
      page: (localizer: Localizer) => pageHead({ type: "contact", address: staticPageAddress("/contact") }, localizer),
      twin: buildContactTwin,
    },
  ] as const;
  const sitemap = buildSitemapXml([]);
  const index = buildAiIndex([]);

  // The home page is the one Static page whose authored Twin is /index.md, not the page path plus .md
  assert.strictEqual(staticPageAddress("/").twinPath, "/index.md");

  for (const { path, nodeType, page, twin: buildTwin } of pages) {
    const copy = staticPage(path, testLocalizer(language));
    const source = staticPage(path, SOURCE_LOCALIZER);
    const address = staticPageAddress(path);
    const head = page(testLocalizer(language));
    const sourceHead = page(testLocalizer(SOURCE_LANGUAGE));
    const twin = twinDocument(buildTwin([]));
    const graph = graphOf(head);
    const socialTitle = metaContent(head, "og:title");
    const sourceSocialTitle = metaContent(sourceHead, "og:title");
    const twinHeading = /^# (.+)$/m.exec(twin)?.[1];
    const pageNode = graph.find((node) => node["url"] === address.canonical && node["@type"] === nodeType);
    const canonical = canonicalHref(head);

    assert.strictEqual(canonical, address.canonical, `${path} canonical`);
    assert.strictEqual(address.twinPath, STATIC_PAGES[path].twinPath, `${path} authored twin path`);
    assert.strictEqual(metaContent(head, "og:url"), address.canonical, `${path} og:url`);
    assert.strictEqual(metaContent(head, "og:image"), GLOBAL_SOCIAL_IMAGE.src, `${path} Open Graph image`);
    assert.strictEqual(metaContent(head, "og:image:type"), GLOBAL_SOCIAL_IMAGE.mime, `${path} Open Graph image type`);
    assert.strictEqual(metaContent(head, "og:image:width"), `${GLOBAL_SOCIAL_IMAGE.width}`, `${path} Open Graph image width`);
    assert.strictEqual(metaContent(head, "og:image:height"), `${GLOBAL_SOCIAL_IMAGE.height}`, `${path} Open Graph image height`);
    assert.strictEqual(metaContent(head, "twitter:image"), GLOBAL_SOCIAL_IMAGE.src, `${path} Twitter image`);
    assert.isNotEmpty(metaContent(head, "og:image:alt"), `${path} social image alt`);
    assert.strictEqual(metaContent(head, "twitter:image:alt"), metaContent(head, "og:image:alt"), `${path} social image alt`);
    assert.include(twin, `canonical: ${JSON.stringify(address.canonical)}`, `${path} twin canonical`);
    assert.include(twin, `[Canonical HTML](${address.canonical})`, `${path} twin source link`);

    assert.strictEqual(metaContent(head, "description"), copy.description, `${path} description`);
    assert.include(twin, `description: ${JSON.stringify(source.description)}`, `${path} twin description`);
    assert.isDefined(socialTitle, `${path} social title`);
    assert.isDefined(sourceSocialTitle, `${path} English social title`);
    assert.notStrictEqual(socialTitle, sourceSocialTitle, `${path} localized title`);
    assert.isDefined(pageNode, `${path} JSON-LD page node`);
    assert.strictEqual(pageNode?.["name"], socialTitle, `${path} JSON-LD title`);
    assert.strictEqual(pageNode?.["description"], metaContent(head, "description"), `${path} JSON-LD description`);
    assert.strictEqual(pageNode?.["inLanguage"], language, `${path} JSON-LD language`);
    assert.isUndefined(pageNode?.["primaryImageOfPage"], `${path} social card stays out of the page graph`);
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
    assert.strictEqual(twinHref(head), address.twinUrl);
    assert.strictEqual(twinHeading, escapeMdInline(sourceSocialTitle ?? ""), `${path} twin H1`);
  }
});
