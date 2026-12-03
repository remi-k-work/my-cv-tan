// Direct unit tests for the shared page head layout behind ./page-head.
// Every page head merges title, indexing directives, social cards, links and the
// JSON-LD graph into one PageHead; these read that layout back through the public
// static and experience heads rather than the module-internal helper.

import { assert, it } from "@effect/vitest";
import { Option, pipe } from "effect";
import { experienceHead, contactHead, educationHead, homeHead } from "../page-head";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, SITE_NAME, AUTHOR_URL, PUBLISHER_URL } from "@/domain/site";
import { INDEXABLE_ROBOTS } from "@/lib/http";
import { STATIC_PAGES } from "@/domain/pages";
import { canonicalLink } from "@/domain/links";
import { LANGUAGE, metaOf, tagContent } from "./readers";
import { sampleEducation, samplePortfolio } from "@/testing/fixtures";
import { contextOf, graphOf, nodeOf, textOf } from "@/features/jsonld/domain/__tests__/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import type { PageHead } from "../models";
import type { SiteLanguage } from "@/domain/language";

// The static heads resolve copy through the primed dictionary, exactly as a request's root loader
// primes it before `head()` runs
await initializeTranslations();

const language: SiteLanguage = LANGUAGE;

it("the shared layout publishes title, description, robots and social tags exactly once", () => {
  const copy = STATIC_PAGES["/contact"].copy;
  const head = contactHead(testLocalizer(language));
  const tags = metaOf(head);

  assert.deepStrictEqual(head.meta?.[0], { title: BRANDED_TITLE(copy.title) });
  assert.strictEqual(tagContent(tags, "name", "description"), copy.description);
  assert.strictEqual(tagContent(tags, "name", "robots"), INDEXABLE_ROBOTS);
  assert.strictEqual(tagContent(tags, "property", "og:title"), copy.title);
  assert.strictEqual(tagContent(tags, "property", "og:description"), copy.description);
  for (const key of ["title", "description", "robots"] as const) {
    const matches = head.meta.filter((tag) => ("title" in tag && key === "title") || ("name" in tag && tag.name === key));
    assert.strictEqual(matches.length, 1, `${key} must be declared exactly once`);
  }
});

it("the shared layout publishes the page's canonical and its single English Markdown representation", () => {
  const head = contactHead(testLocalizer(language));

  assert.deepStrictEqual(head.links, [
    { rel: "canonical", href: "https://www.remiforge.dev/contact" },
    { rel: "alternate", type: "text/markdown", href: "https://www.remiforge.dev/contact.md" },
  ]);
  // Site-wide discovery and identity links live on the root head; the leaf adds nothing site-wide
  assert.notInclude(JSON.stringify(head.links), '"rel":"describedby"');
  assert.notInclude(JSON.stringify(head.links), '"rel":"author"');
});

it("the shared layout publishes exactly one JSON-LD block merging site entities with the page graph", () => {
  const head = homeHead({ experienceList: [], ...testLocalizer(language) });
  assert.strictEqual(head.scripts?.length, 1);
  const script = head.scripts?.[0]?.children;
  // The document declares the schema.org vocabulary before the graph it carries
  assert.strictEqual(contextOf(script), "https://schema.org");
  assert.isDefined(nodeOf(graphOf(script), "WebSite"));
  assert.isDefined(nodeOf(graphOf(script), "Person"));
  assert.isDefined(nodeOf(graphOf(script), "ProfilePage"));
});

it("experienceHead builds on pageHead with article social type and canonical link", () => {
  const head = experienceHead({ experience: samplePortfolio, ...testLocalizer(language) });
  const tags = metaOf(head);

  assert.strictEqual(tagContent(tags, "property", "og:type"), "article");
  assert.strictEqual(head.links?.find((link) => link.rel === "canonical")?.href, "https://www.remiforge.dev/sample-role");
  assert.strictEqual(tagContent(tags, "property", "og:url"), "https://www.remiforge.dev/sample-role");
  assert.strictEqual(head.scripts?.length, 1);
});

it("experienceHead names the experience kind as the article section", () => {
  // og:article:section is the one tag that tells a card reader which of the two kinds of page this
  // is, and it follows the experience type rather than a second table that has to agree with it.
  assert.strictEqual(
    tagContent(metaOf(experienceHead({ experience: samplePortfolio, ...testLocalizer(language) })), "property", "article:section"),
    "portfolio"
  );
  assert.strictEqual(
    tagContent(metaOf(experienceHead({ experience: { ...samplePortfolio, kind: "employment" }, ...testLocalizer(language) })), "property", "article:section"),
    "employment"
  );
});

it("experienceHead uses the global banner for Twitter when no screenshot exists", () => {
  const head = experienceHead({ experience: { ...samplePortfolio, imageName: "" }, ...testLocalizer(language) });
  const tags = metaOf(head);

  assert.strictEqual(tagContent(tags, "name", "twitter:image"), GLOBAL_SOCIAL_IMAGE.src);
  assert.strictEqual(tagContent(tags, "property", "og:image"), GLOBAL_SOCIAL_IMAGE.src);
});

it("static page heads share the layout, each supplying its own canonical and Markdown twin", () => {
  const head = contactHead({ ...testLocalizer(language) });
  const tags = metaOf(head);

  assert.strictEqual(tagContent(tags, "name", "robots"), INDEXABLE_ROBOTS);
  assert.strictEqual(tagContent(tags, "property", "og:type"), "website");
  assert.strictEqual(head.links?.[0]?.href, "https://www.remiforge.dev/contact");
  assert.strictEqual(head.links?.[1]?.href, "https://www.remiforge.dev/contact.md");
  assert.strictEqual(head.scripts?.length, 1);
});

it("experienceHead omits unsupported publication dates and keyword meta", () => {
  const head = experienceHead({ experience: samplePortfolio, ...testLocalizer("en") });
  const dated = JSON.stringify(head.meta);
  // og:article:published_time is a meta tag the head would emit; the source data carries a year
  // only, so no guessed date is fabricated in meta tags
  assert.notInclude(dated, "article:published_time");
  assert.notInclude(dated, "datePublished");
  assert.notInclude(dated, '"name":"keywords"');
  assert.notInclude(dated, "article:tag");

  // The authored year is a display string ("Mar 2026", "2005 – 2007", "Too Long"), not an ISO
  // date, so it is never published as schema.org datePublished. It stays a factual "year" field in
  // the Markdown twin instead of a freshness claim the graph cannot substantiate.
  const graph = graphOf(head.scripts?.[0]?.children);
  assert.notInclude(JSON.stringify(graph), "datePublished");

  const undated = JSON.stringify(experienceHead({ experience: { ...samplePortfolio, year: "Too Long" }, ...testLocalizer("en") }).meta);
  assert.notInclude(undated, "article:published_time");
  assert.notInclude(undated, "datePublished");
});

it("a detail page publishes the article card and its author, while the list pages stay website", () => {
  // The GEO guide's authoritative-attribution step: an experience detail page is document-like
  // — one authored subject with a headline and prose — so it publishes og:type "article" plus the
  // `article:author` a surface reading only og: tags can extract. The three list pages have no
  // claimed subject of their own and stay "website".
  const detail = JSON.stringify(experienceHead({ experience: samplePortfolio, ...testLocalizer("en") }));
  assert.include(detail, '"property":"og:type","content":"article"');
  // A followable profile URL, not a display name: og:article:author is read as a link
  assert.include(detail, `"property":"article:author","content":"${AUTHOR_URL}"`);
  assert.notInclude(detail, `"property":"article:author","content":"${SITE_NAME}"`);

  const listPages = [
    homeHead({ experienceList: [], ...testLocalizer("en") }),
    educationHead({ educationList: [], ...testLocalizer("en") }),
    contactHead({ ...testLocalizer("en") }),
  ];

  for (const head of listPages) {
    assert.include(JSON.stringify(head.meta), '"property":"og:type","content":"website"');
    assert.notInclude(JSON.stringify(head.meta), "article:author");
  }
});

it("each card's alt describes the picture that card actually shows", () => {
  // Both social cards use the same page-specific picture, so their alt text must agree too. Read
  // each alt back beside the image its card names rather than assuming the two surfaces cannot drift.
  const contentOf = (head: PageHead, tag: "og:image:alt" | "twitter:image:alt") => {
    const meta = metaOf(head);
    return meta.find((entry) => entry[tag.startsWith("og:") ? "property" : "name"] === tag)?.content;
  };

  const srcOf = (target: PageHead, tag: "og:image" | "twitter:image") => {
    const meta = metaOf(target);
    return meta.find((entry) => entry[tag.startsWith("og:") ? "property" : "name"] === tag)?.content;
  };

  const head = experienceHead({ experience: samplePortfolio, ...testLocalizer("en") });
  assert.include(srcOf(head, "og:image") ?? "", "01-a.webp");
  assert.strictEqual(contentOf(head, "og:image:alt"), "Screenshot of Portfolio project: Full-Stack Developer");
  assert.strictEqual(srcOf(head, "twitter:image"), srcOf(head, "og:image"));
  assert.strictEqual(contentOf(head, "twitter:image:alt"), contentOf(head, "og:image:alt"));

  // A screenshot-less experience falls back to the localized banner on both cards
  const bare = experienceHead({ experience: { ...samplePortfolio, imageName: "" }, ...testLocalizer("en") });
  assert.include(srcOf(bare, "og:image") ?? "", "opengraph-image.jpg");
  assert.strictEqual(srcOf(bare, "twitter:image"), srcOf(bare, "og:image"));
  assert.strictEqual(contentOf(bare, "og:image:alt"), "Portfolio collage showing web development skills and project screenshots");
  assert.strictEqual(contentOf(bare, "twitter:image:alt"), contentOf(bare, "og:image:alt"));

  const polish = experienceHead({ experience: samplePortfolio, ...testLocalizer("pl") });
  assert.strictEqual(contentOf(polish, "og:image:alt"), "Zrzut ekranu przedstawiający Projekt osobisty: Full-Stack Developer");
  assert.strictEqual(contentOf(polish, "twitter:image:alt"), contentOf(polish, "og:image:alt"));

  // The localized banner alt was the old card unit test's only live assertion of this translation
  const barePolish = experienceHead({ experience: { ...samplePortfolio, imageName: "" }, ...testLocalizer("pl") });
  assert.strictEqual(contentOf(barePolish, "og:image:alt"), "Kolaż portfolio przedstawiający umiejętności tworzenia stron i zrzuty projektów");
  assert.strictEqual(contentOf(barePolish, "twitter:image:alt"), contentOf(barePolish, "og:image:alt"));

  // A screen-reader user hears a sentence, not a bare repeat of the title the card already shows
  assert.include(contentOf(head, "og:image:alt") ?? "", "Full-Stack Developer");
  assert.notStrictEqual(contentOf(head, "og:image:alt"), "Full-Stack Developer");
});

it("the public heads publish the shared Open Graph and Twitter card facts", () => {
  // The card assembly is private to the head builder; read it back through the public heads so the
  // assertions survive the module's deletion and fail only when the emitted tags change.
  const alternatesOf = (head: PageHead) =>
    metaOf(head)
      .filter((tag) => tag.property === "og:locale:alternate")
      .map((tag) => tag.content);

  const english = homeHead({ experienceList: [], ...testLocalizer("en") });
  const englishTags = metaOf(english);
  assert.strictEqual(tagContent(englishTags, "property", "og:site_name"), SITE_NAME);
  assert.strictEqual(tagContent(englishTags, "name", "twitter:card"), "summary_large_image");
  assert.deepStrictEqual(alternatesOf(english), ["pl_PL"]);

  const polish = homeHead({ experienceList: [], ...testLocalizer("pl") });
  assert.deepStrictEqual(alternatesOf(polish), ["en_US"]);

  const article = metaOf(experienceHead({ experience: samplePortfolio, ...testLocalizer("en") }));
  assert.strictEqual(tagContent(article, "property", "article:publisher"), PUBLISHER_URL);
});

it("localized metadata uses authored SEO copy and emits the English Markdown representation", () => {
  assert.deepStrictEqual(canonicalLink("https://www.remiforge.dev/education"), { rel: "canonical", href: "https://www.remiforge.dev/education" });

  const head = homeHead({ experienceList: [], ...testLocalizer("pl") });
  const html = JSON.stringify(head);
  const pl = testTranslate("pl");
  const { title, description } = STATIC_PAGES["/"].copy;
  // The dictionary, not the source, supplies these strings; proving they differ keeps this test
  // from passing trivially against the English fallback
  assert.notStrictEqual(pl(title), title);
  assert.include(html, pl(title));
  assert.include(html, pl(description));
  assert.include(html, `Remi Forge ● ${pl(title)}`);
  assert.include(html, '"content":"pl_PL"');
  assert.include(html, "https://www.remiforge.dev/index.md");
  // The HTML page remains language-negotiated at one URL; its alternate link names the matching
  // Markdown representation and does not mislabel that media type as a localized HTML URL.
  assert.deepStrictEqual(
    head.links.map(({ rel }) => rel),
    ["canonical", "alternate"]
  );
  assert.strictEqual(head.links[0]?.href, "https://www.remiforge.dev/");
  assert.strictEqual(head.links.find(({ type }) => type === "text/markdown")?.href, "https://www.remiforge.dev/index.md");
});

it("og:url is byte-equal to the canonical link on every page kind", () => {
  // The builder resolves the canonical once and both surfaces publish that same string. Running the
  // URL math twice — once for the <link> and again for og:url — is how two spellings of one
  // document drift apart, which hands crawlers a duplicate-URL signal it has to reconcile.
  const ogUrlOf = (head: ReturnType<typeof homeHead>) => {
    const meta = metaOf(head);
    return meta.find((tag) => tag["property"] === "og:url")?.content;
  };
  const canonicalOf = (head: ReturnType<typeof homeHead>) => head.links?.find((tag) => tag.rel === "canonical")?.href;

  for (const head of [
    homeHead({ experienceList: [], ...testLocalizer("en") }),
    educationHead({ educationList: [], ...testLocalizer("pl") }),
    contactHead({ ...testLocalizer("en") }),
    experienceHead({ experience: { ...samplePortfolio, slug: "résumé & more" }, ...testLocalizer("pl") }),
  ]) {
    assert.strictEqual(ogUrlOf(head), canonicalOf(head));
    // Both are absolute, so a scraper never has to resolve an origin
    assert.isTrue((ogUrlOf(head) ?? "").startsWith("https://"));
  }
});

// The graph's node shapes belong to the jsonld feature; what the head itself must guarantee is that
// its own two surfaces agree and that it never claims more than the data supports.
it("the experience graph names the same image as its social card and claims no date it cannot substantiate", () => {
  const head = experienceHead({ experience: samplePortfolio, ...testLocalizer("en") });
  const graph = graphOf(head.scripts?.[0]?.children);
  const ogImage = tagContent(metaOf(head), "property", "og:image");

  // The page node's image is the card's image: the two surfaces cannot publish different pictures
  assert.deepStrictEqual(nodeOf(graph, "WebPage")?.primaryImageOfPage, {
    "@type": "ImageObject",
    url: ogImage,
    width: 1600,
    height: 900,
  });
  // The publisher edge gives the item authoritative attribution
  assert.deepStrictEqual(nodeOf(graph, "SoftwareSourceCode")?.publisher, { "@id": "https://www.remiforge.dev/#publisher" });
  // The dataset carries a year string, not dates, so the graph never fabricates them
  assert.notInclude(JSON.stringify(graph), "startDate");
  assert.notInclude(JSON.stringify(graph), "endDate");
});

it("no page head emits an ItemList: Google's Carousel beta only supports Course, Movie, Recipe and Restaurant", () => {
  const heads = [
    homeHead({ experienceList: [samplePortfolio], ...testLocalizer("en") }),
    educationHead({ educationList: sampleEducation, ...testLocalizer("en") }),
    contactHead({ ...testLocalizer("en") }),
    experienceHead({ experience: samplePortfolio, ...testLocalizer("en") }),
  ];
  // Any ItemList on this site could only ever surface as an invalid carousel candidate
  for (const head of heads) assert.notInclude(JSON.stringify(head.scripts), '"@type":"ItemList"');
});

it("experience structured data escapes hostile narrative text so it cannot break out of the script tag", () => {
  const hostile = experienceHead({
    experience: { ...samplePortfolio, txt: "evil </script><script>alert(1)</script>" },
    ...testLocalizer("en"),
  });
  const [graph] = hostile.scripts ?? [];
  assert.notInclude(graph?.children, "</script>");
  assert.include(graph?.children, "\\u003C");
  // The escape is transparent: parsers still see the original text
  const description = pipe(
    Option.fromNullishOr(nodeOf(graphOf(graph?.children), "WebPage")),
    Option.flatMap((node) => textOf(node.description)),
    Option.getOrThrow
  );
  assert.include(description, "</script>");
});
