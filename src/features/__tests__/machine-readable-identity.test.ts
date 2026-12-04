import { assert, it } from "@effect/vitest";
import { Schema, Record } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { STATIC_PAGES, staticPage } from "@/domain/pages";
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { PageTitle } from "@/ui/page-title";
import { BRANDED_TITLE } from "@/domain/site";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { absoluteUrl } from "@/domain/urls";
import { negotiatedHtmlHeaders } from "@/lib/http";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { buildContactTwin, buildEducationTwin, buildExperienceTwin, buildHomeTwin, twinDocument } from "@/features/markdown/domain/twins";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { graphOf } from "@/features/jsonld/domain/__tests__/fixtures";
import { metaOf, tagContent } from "@/features/document-head/domain/__tests__/readers";
import { experienceImageAlt, experiencePageReference, experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { ExperienceList } from "@/features/experience/domain/models";
import experienceEn from "@/assets/data/en/experience.json";
import type { PageHead } from "@/features/document-head/domain/models";

// The static heads resolve copy through the primed dictionary, just as the root loader primes it
await initializeTranslations();

const metaContent = (head: PageHead, key: string) => {
  const tags = metaOf(head);
  return tagContent(tags, "property", key) ?? tagContent(tags, "name", key);
};

it("the head, Structured-data graph, Twin and visible detail heading share one Page identity", () => {
  const language = "pl";
  const identity = experiencePageIdentity(sampleEmployment, testLocalizer(language));
  const source = experiencePageIdentity(sampleEmployment, SOURCE_LOCALIZER);
  const head = experienceHead({ experience: sampleEmployment, ...testLocalizer(language) });
  const graph = graphOf(head.scripts?.[0]?.children);
  const webPage = graph.find((node) => node["@type"] === "WebPage");
  const twin = twinDocument(buildExperienceTwin(source));

  // One headline: the og:title, the WebPage node and the twin's H1.
  assert.strictEqual(metaContent(head, "og:title"), identity.title);
  assert.strictEqual(webPage?.["name"], identity.title);
  assert.include(twin, `# ${source.title}`);

  // One description: the meta description, the WebPage node, and the twin frontmatter plus pull
  // quote. The twin reuses the excerpt verbatim rather than summarizing the body a second way.
  assert.strictEqual(metaContent(head, "description"), identity.description);
  assert.strictEqual(webPage?.["description"], identity.description);
  assert.include(twin, `description: ${JSON.stringify(source.description)}`);

  // One language: the HTTP envelope and WebPage node follow the served HTML language, while the
  // Twin is always the English source document.
  assert.strictEqual(negotiatedHtmlHeaders(identity.language)["Content-Language"], identity.language);
  assert.strictEqual(webPage?.["inLanguage"], identity.language);
  assert.include(twin, `lang: ${JSON.stringify(SOURCE_LANGUAGE)}`);

  // One canonical: the <link>, og:url, the WebPage url and the twin frontmatter.
  assert.strictEqual(head.links?.find(({ rel }) => rel === "canonical")?.href, identity.canonical);
  assert.strictEqual(metaContent(head, "og:url"), identity.canonical);
  assert.strictEqual(webPage?.["url"], identity.canonical);
  assert.include(twin, `canonical: ${JSON.stringify(identity.canonical)}`);
  assert.include(twin, `[Canonical HTML](${identity.canonical})`);

  // The route's visible H1 uses this same localized headline rather than the homepage heading.
  const renderedHeader = renderToStaticMarkup(createElement(ExperienceHeader, { experience: sampleEmployment, heading: identity.title, headingLevel: 1 }));
  assert.include(renderedHeader, `<h1 class="text-xl">${identity.title}</h1>`);

  // One screenshot: the social card, JSON-LD and queryable twin facts name the same verified file.
  const primaryImage = webPage?.["primaryImageOfPage"] as { readonly url?: string } | undefined;
  assert.strictEqual(primaryImage?.url, metaContent(head, "og:image"));
  assert.include(metaContent(head, "og:image") ?? "", "/images/01-a.webp");
  assert.include(twin, `image: ${JSON.stringify(metaContent(head, "og:image"))}`);
  assert.include(twin, `image_alt: ${JSON.stringify(experienceImageAlt(source.title, SOURCE_LOCALIZER))}`);

  // The repository stays structured in both machine-readable representations, not just a body link.
  assert.include(twin, `repository: "https://github.com/example/repo"`);
  assert.include(JSON.stringify(webPage?.relatedLink), "https://github.com/example/repo");

  // Crawl discovery names the same canonical and verified image, never a separately rebuilt URL.
  const sitemapEntry = buildSitemapXml([sampleEmployment]).split(`<loc>${identity.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
  assert.notStrictEqual(sitemapEntry, "");
  assert.include(sitemapEntry, `<image:loc>${metaContent(head, "og:image")}</image:loc>`);
  const index = buildAiIndex([sampleEmployment]);
  assert.include(index, `](${absoluteUrl(identity.twinPath)})`);
  assert.include(index, `[HTML](${identity.canonical})`);
});

it("each Static page's head, Structured-data graph and English Twin publish one canonical, description and language", () => {
  // The static half of the same agreement: the head and its graph read the static-page identity for
  // the served language, while the Twin is always the English source document. No surface
  // rebuilds a URL or substitutes a visible heading for its authored title.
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
    const head = buildHead({ experienceList: [], educationList: [], ...testLocalizer(language) });
    const twin = twinDocument(buildTwin([]));
    const graph = graphOf(head.scripts[0]?.children);
    const pageNode = graph.find(
      (node) => node["url"] === copy.canonical && ["ProfilePage", "CollectionPage", "ContactPage"].some((type) => node["@type"] === type)
    );
    const canonical = head.links?.find(({ rel }) => rel === "canonical")?.href;

    assert.strictEqual(canonical, copy.canonical, `${path} canonical`);
    assert.strictEqual(metaContent(head, "og:url"), copy.canonical, `${path} og:url`);
    assert.include(twin, `canonical: ${JSON.stringify(source.canonical)}`, `${path} twin canonical`);
    assert.include(twin, `[Canonical HTML](${source.canonical})`, `${path} twin source link`);

    assert.strictEqual(metaContent(head, "description"), copy.description, `${path} description`);
    assert.include(twin, `description: ${JSON.stringify(source.description)}`, `${path} twin description`);
    assert.strictEqual(metaContent(head, "og:title"), copy.title, `${path} social title`);
    assert.isDefined(pageNode, `${path} JSON-LD page node`);
    assert.strictEqual(pageNode?.["name"], copy.title, `${path} JSON-LD title`);
    assert.strictEqual(pageNode?.["description"], copy.description, `${path} JSON-LD description`);
    assert.strictEqual(pageNode?.["inLanguage"], language, `${path} JSON-LD language`);
    assert.strictEqual(negotiatedHtmlHeaders(language)["Content-Language"], language, `${path} HTTP language`);
    assert.include(twin, `lang: ${JSON.stringify(SOURCE_LANGUAGE)}`, `${path} twin language`);

    // The sitemap and concise AI index cite this same canonical; the sitemap also discovers the
    // exact social image while the English-only index retrieves the source-language twin.
    const sitemapEntry = sitemap.split(`<loc>${copy.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
    assert.notStrictEqual(sitemapEntry, "", `${path} sitemap entry`);
    assert.include(sitemapEntry, `<image:loc>${metaContent(head, "og:image")}</image:loc>`, `${path} sitemap image`);
    const sourceTwin = absoluteUrl(STATIC_PAGES[path].twinPath);
    const indexEntry = index.split("\n").find((line) => line.includes(`](${sourceTwin})`));
    assert.isDefined(indexEntry, `${path} AI index entry`);
    assert.include(indexEntry ?? "", `[HTML](${copy.canonical})`, `${path} AI index canonical`);
    assert.include(indexEntry ?? "", STATIC_PAGES[path].indexSummary, `${path} AI index summary`);

    // The branded document title is one template applied to each Static page's authored title. Both
    // surfaces read it from BRANDED_TITLE, so a separator change cannot leave the twin's frontmatter
    // spelling the head's <title> a different way.
    assert.include(JSON.stringify(head.meta), JSON.stringify({ title: BRANDED_TITLE(copy.title) }));
    assert.include(twin, `title: ${JSON.stringify(BRANDED_TITLE(source.title))}`);
    // Every page advertises the single English Twin, whatever language the head serves.
    const markdownLink = head.links.find(({ rel, type }) => rel === "alternate" && type === "text/markdown");
    assert.strictEqual(markdownLink?.href, absoluteUrl(STATIC_PAGES[path].twinPath));

    // The visible H1 reads the served static-page copy while the twin's H1 reads the English source;
    // nothing else pins the two together, so a drift between the rendered page and its
    // machine-readable twin would slip past every feature-local test.
    assert.strictEqual(copy.heading, testTranslate(language)(STATIC_PAGES[path].copy.heading), `${path} identity heading`);
    assert.include(twin, `# ${source.heading}`, `${path} twin H1`);
    const visible = renderToStaticMarkup(
      createElement(PageTitle, {
        heading: copy.heading,
        eyebrow: copy.heading,
        intro: copy.lead,
      })
    );
    assert.include(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(visible)?.[1] ?? "", copy.heading, `${path} visible H1`);
  }
});

it("every advertised download is published by the sitemap, the AI index and the education twin alike", () => {
  // DOWNLOADABLE_DOCUMENTS is declared once and projected onto three surfaces. Each surface's own
  // test checks its copy of the list, which cannot notice a document that a fourth projection
  // forgot; comparing the three outputs against each other is what actually catches a new download
  // appearing on one surface and going missing from another.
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
  // The static pages and downloads are compared across surfaces by the tests above; experiences
  // were only sampled. This walks the real authored experience data so a filter or builder change that
  // drops one experience from one projection fails here rather than shipping a partial graph.
  const experiences = Schema.decodeUnknownSync(ExperienceList)(experienceEn);
  const sitemap = buildSitemapXml(experiences);
  const index = buildAiIndex(experiences);
  const home = twinDocument(buildHomeTwin(experiences));

  const expectedCanonicals = new Set(experiences.map((experience) => experiencePageReference(experience, SOURCE_LOCALIZER).canonical));
  const expectedTwins = new Set(experiences.map((experience) => absoluteUrl(experiencePageReference(experience, SOURCE_LOCALIZER).twinPath)));
  assert.strictEqual(expectedCanonicals.size, experiences.length, "the authored experiences have duplicate canonical URLs");
  assert.strictEqual(expectedTwins.size, experiences.length, "the authored experiences have duplicate twin URLs");

  // Sitemap: remove the static pages and downloads, then compare the remainder as a set
  const sitemapLocations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]!);
  const nonExperienceLocations = new Set([
    ...Record.keys(STATIC_PAGES).map((path) => absoluteUrl(path)),
    ...DOWNLOADABLE_DOCUMENTS.map(({ path }) => absoluteUrl(path)),
  ]);
  assert.deepStrictEqual(new Set(sitemapLocations.filter((location) => !nonExperienceLocations.has(location))), expectedCanonicals);

  // AI index and home twin: remove the static page twins, then compare the remaining Markdown links
  const pageTwinUrls = new Set(Record.keys(STATIC_PAGES).map((path) => absoluteUrl(STATIC_PAGES[path].twinPath)));
  const detailTwinsIn = (document: string) =>
    new Set(Array.from(document.matchAll(/\]\((https:\/\/[^)\s]+\.md)\)/g), (match) => match[1]!).filter((url) => !pageTwinUrls.has(url)));
  assert.deepStrictEqual(detailTwinsIn(index), expectedTwins);
  assert.deepStrictEqual(detailTwinsIn(home), expectedTwins);
});
