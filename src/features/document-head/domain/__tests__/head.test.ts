// Every head this module publishes, read back through its public builders: the root and route
// resolvers decide which head a match chain reaches, and each content builder decides what that head
// contains. One document, one route, one set of rules — so the route outcome and the content it
// selects are asserted side by side.

import { assert, it } from "@effect/vitest";
import { Option, pipe } from "effect";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { contactHead, educationHead, experienceHead, homeHead, notFoundHead, rootHead, routeHead, unavailableHead } from "../head";
import { headLanguage, headRobots } from "../helpers";
import { STATIC_PAGES } from "@/domain/pages";
import { LANGUAGE, metaOf, tagContent } from "./readers";
import { sampleEducation, samplePortfolio } from "@/testing/fixtures";
import { contextOf, graphOf, nodeOf, textOf } from "@/features/jsonld/domain/__tests__/fixtures";
import type { PageHead } from "../models";
import type { SiteLanguage } from "@/domain/language";
import { BRANDED_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, UNAVAILABLE_COPY } from "@/domain/site";

// The static heads resolve copy through the primed dictionary, exactly as a request's root loader
// primes it before `head()` runs
await initializeTranslations();

const language: SiteLanguage = LANGUAGE;

const pageHeadFromInput = (title: string, language: "en" | "pl"): PageHead => ({
  meta: [
    { title: `Remi Forge ● ${title}` },
    { name: "robots", content: INDEXABLE_ROBOTS },
    { property: "og:locale", content: language === "pl" ? "pl_PL" : "en_US" },
  ],
  links: [{ rel: "canonical", href: "https://www.remiforge.dev/" }],
  scripts: [],
});

// --- The root and route resolvers ---

it("rootHead defaults to noindex, handles not-found markers, and returns fresh arrays per call", () => {
  const siteHead = rootHead([], testLocalizer("en"));
  assert.deepStrictEqual(siteHead.scripts, []);
  assert.include(JSON.stringify(siteHead.meta), `"content":"${NOINDEX_FOLLOW}"`);
  assert.include(JSON.stringify(siteHead.meta), SITE_DESCRIPTION);
  assert.isFalse(siteHead.links.some(({ rel, type }) => rel === "alternate" && type === "text/plain"));

  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const fallback = rootHead([{ loaderData: { language: "pl" }, status: "success" }, marker], testLocalizer("pl"));
    const rendered = JSON.stringify(fallback.meta);
    assert.include(rendered, '"title":"Remi Forge ● Nie znaleziono"');
    assert.include(rendered, NOINDEX_FOLLOW);
    assert.notInclude(JSON.stringify(fallback.links), '"rel":"canonical"');
  }

  const matches = [{ loaderData: { language: "en" }, status: "success" }] as const;
  const first = rootHead(matches, testLocalizer("en"));
  const second = rootHead(matches, testLocalizer("en"));
  assert.notStrictEqual(first.meta, second.meta);
  assert.notStrictEqual(first.links, second.links);
});

it("routeHead fails closed on unresolved/error chains, delegates 404s to root, and matches headRobots", () => {
  const failingChains = [
    { loaderData: undefined, matches: [] as const, matchStatus: "success" as const, fallbackPath: "/contact", language: "en" as const },
    {
      loaderData: null,
      matches: [{ loaderData: { language: "pl" }, status: "success" }] as const,
      matchStatus: "success" as const,
      fallbackPath: "/missing",
      language: "pl" as const,
    },
    {
      loaderData: { stale: "data" },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }] as const,
      matchStatus: "pending" as const,
      fallbackPath: "/contact",
      language: "pl" as const,
    },
  ];

  for (const { loaderData, matches, matchStatus, fallbackPath, language } of failingChains) {
    let builderCalled = false;
    const head = routeHead(
      {
        loaderData,
        matches,
        matchStatus,
        fallbackPath,
        build: () => {
          builderCalled = true;
          return pageHeadFromInput("Stale", language);
        },
      },
      testLocalizer(language)
    );
    assert.isFalse(builderCalled);
    assert.include(JSON.stringify(head.meta), NOINDEX_FOLLOW);
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: `https://www.remiforge.dev${fallbackPath}` }]);
    assert.deepStrictEqual(head.scripts, []);
  }

  const scenarios = [
    {
      matchStatus: "success",
      matches: [
        { loaderData: { language: "pl" }, status: "success" },
        { loaderData: { title: "Ok" }, status: "success" },
      ],
    },
    {
      matchStatus: "error",
      matches: [
        { loaderData: { language: "pl" }, status: "success" },
        { loaderData: { title: "Stale" }, status: "error" },
      ],
    },
  ] as const;

  for (const { matches, matchStatus } of scenarios) {
    const head = routeHead(
      { loaderData: { title: "Ok" }, matches, matchStatus, fallbackPath: "/contact", build: (data) => pageHeadFromInput(data.title, "pl") },
      testLocalizer("pl")
    );
    const robots = head.meta.find((tag) => "name" in tag && tag.name === "robots");
    assert.strictEqual(robots !== undefined && "content" in robots ? robots.content : undefined, headRobots(matches));
  }
});

it("headLanguage resolves the root loader locale and falls back safely", () => {
  assert.strictEqual(headLanguage([{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }]), "pl");
  assert.strictEqual(headLanguage([{ loaderData: { language: "de" } }]), "en");
  assert.strictEqual(headLanguage([]), "en");
});

// --- The content builders: one table over every page kind ---

// The four public heads are one layout with different facts, so the layout assertions run once and
// each page supplies its own row. A builder that stopped publishing its own canonical, Twin link or
// og:type fails here rather than in a prose test nobody reads twice.
const contentCases: ReadonlyArray<{
  readonly name: string;
  readonly head: PageHead;
  readonly canonical: string;
  readonly twinPath: string;
  readonly ogType: string;
}> = [
  {
    name: "home",
    head: homeHead({ experienceList: [], ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/",
    twinPath: "https://www.remiforge.dev/index.md",
    ogType: "website",
  },
  {
    name: "education",
    head: educationHead({ educationList: sampleEducation, ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/education",
    twinPath: "https://www.remiforge.dev/education.md",
    ogType: "website",
  },
  {
    name: "contact",
    head: contactHead(testLocalizer(language)),
    canonical: "https://www.remiforge.dev/contact",
    twinPath: "https://www.remiforge.dev/contact.md",
    ogType: "website",
  },
  {
    name: "experience-employment",
    head: experienceHead({ experience: samplePortfolio, ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/sample-role",
    twinPath: "https://www.remiforge.dev/sample-role.md",
    ogType: "article",
  },
  {
    name: "experience-portfolio",
    head: experienceHead({ experience: { ...samplePortfolio, kind: "portfolio" }, ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/sample-role",
    twinPath: "https://www.remiforge.dev/sample-role.md",
    ogType: "article",
  },
];

it("every content head publishes one title, description, robots directive and canonical", () => {
  for (const { name, head, canonical, twinPath, ogType } of contentCases) {
    const tags = metaOf(head);
    const title = head.meta.find((tag) => "title" in tag);
    const branded = title !== undefined && "title" in title ? title.title : undefined;

    assert.include(branded ?? "", "Remi Forge ● ", `${name} brands its title`);
    assert.strictEqual(tagContent(tags, "name", "robots"), INDEXABLE_ROBOTS, `${name} is indexable`);
    assert.strictEqual(head.links?.[0]?.href, canonical, `${name} canonical link`);
    assert.strictEqual(head.links?.[0]?.rel, "canonical", `${name} canonical rel`);
    assert.strictEqual(head.links?.[1]?.href, twinPath, `${name} twin link`);
    assert.strictEqual(tagContent(tags, "property", "og:type"), ogType, `${name} og:type`);
    assert.strictEqual(tagContent(tags, "property", "og:url"), canonical, `${name} og:url equals canonical`);

    for (const key of ["title", "description", "robots"] as const) {
      const matches = head.meta.filter((tag) => ("title" in tag && key === "title") || ("name" in tag && tag.name === key));
      assert.strictEqual(matches.length, 1, `${name} declares ${key} exactly once`);
    }

    // Exactly one JSON-LD block, and it merges the site entities with the page graph
    assert.strictEqual(head.scripts?.length, 1, `${name} publishes one script`);
    const script = head.scripts?.[0]?.children;
    assert.strictEqual(contextOf(script), "https://schema.org", `${name} declares the vocabulary`);
    assert.isDefined(nodeOf(graphOf(script), "WebSite"), `${name} merges the site entity`);
    assert.isDefined(nodeOf(graphOf(script), "Person"), `${name} merges the person entity`);
  }
});

it("the content heads publish no site-wide relations and no dated or list claims", () => {
  for (const { name, head } of contentCases) {
    for (const rel of ["me", "author", "describedby", "sitemap"]) {
      assert.deepStrictEqual(
        head.links.filter(({ rel: tag }) => tag === rel),
        [],
        `${name} must not declare ${rel}`
      );
    }
    // An ItemList could only ever surface as an invalid Google carousel candidate
    assert.notInclude(JSON.stringify(head.scripts), '"@type":"ItemList"', `${name} publishes no ItemList`);
  }
});

it("experienceHead is the only article head, and it names its kind and card facts", () => {
  const article = metaOf(experienceHead({ experience: samplePortfolio, ...testLocalizer(language) }));
  assert.strictEqual(tagContent(article, "property", "og:type"), "article");
  assert.strictEqual(tagContent(article, "property", "article:section"), "portfolio");
  assert.include(tagContent(article, "property", "article:author") ?? "", "https://www.remiforge.dev/");
  assert.strictEqual(tagContent(article, "property", "article:publisher"), "https://www.remiforge.dev/");

  const employment = experienceHead({ experience: { ...samplePortfolio, kind: "employment" }, ...testLocalizer(language) });
  assert.strictEqual(tagContent(metaOf(employment), "property", "article:section"), "employment");

  const listPages = [
    homeHead({ experienceList: [], ...testLocalizer("en") }),
    educationHead({ educationList: [], ...testLocalizer("en") }),
    contactHead({ ...testLocalizer("en") }),
  ];
  for (const head of listPages) {
    assert.include(JSON.stringify(head.meta), '"property":"og:type","content":"website"');
    assert.notInclude(JSON.stringify(head.meta), "article:author");
  }

  // The authored year is a display string, not an ISO date, so no date is fabricated
  const dated = JSON.stringify(experienceHead({ experience: { ...samplePortfolio, year: "Too Long" }, ...testLocalizer("en") }).meta);
  assert.notInclude(dated, "article:published_time");
  assert.notInclude(dated, "datePublished");
  assert.notInclude(dated, '"name":"keywords"');
  assert.notInclude(dated, "article:tag");
});

it("each social card's alt describes the picture that card actually shows", () => {
  const contentOf = (head: PageHead, tag: "og:image:alt" | "twitter:image:alt") => {
    const meta = metaOf(head);
    return meta.find((entry) => entry[tag.startsWith("og:") ? "property" : "name"] === tag)?.content;
  };
  const srcOf = (head: PageHead, tag: "og:image" | "twitter:image") => {
    const meta = metaOf(head);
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
  assert.strictEqual(contentOf(bare, "og:image:alt"), "Portfolio collage showing web development skills and project screenshots");

  const polish = experienceHead({ experience: samplePortfolio, ...testLocalizer("pl") });
  assert.strictEqual(contentOf(polish, "og:image:alt"), "Zrzut ekranu przedstawiający Projekt osobisty: Full-Stack Developer");

  const barePolish = experienceHead({ experience: { ...samplePortfolio, imageName: "" }, ...testLocalizer("pl") });
  assert.strictEqual(contentOf(barePolish, "og:image:alt"), "Kolaż portfolio przedstawiający umiejętności tworzenia stron i zrzuty projektów");

  // A screen-reader user hears a sentence, not a bare repeat of the title the card already shows
  assert.include(contentOf(head, "og:image:alt") ?? "", "Full-Stack Developer");
  assert.notStrictEqual(contentOf(head, "og:image:alt"), "Full-Stack Developer");
});

it("the static heads publish shared card facts and resolve their copy from the dictionary", () => {
  const alternatesOf = (head: PageHead) =>
    metaOf(head)
      .filter((tag) => tag.property === "og:locale:alternate")
      .map((tag) => tag.content);

  const english = homeHead({ experienceList: [], ...testLocalizer("en") });
  const englishTags = metaOf(english);
  assert.strictEqual(tagContent(englishTags, "property", "og:site_name"), SITE_NAME);
  assert.strictEqual(tagContent(englishTags, "name", "twitter:card"), "summary_large_image");
  assert.deepStrictEqual(alternatesOf(english), ["pl_PL"]);
  assert.deepStrictEqual(alternatesOf(homeHead({ experienceList: [], ...testLocalizer("pl") })), ["en_US"]);

  // The dictionary supplies the Polish copy, which proves the head did not fall back to English
  const head = homeHead({ experienceList: [], ...testLocalizer("pl") });
  const html = JSON.stringify(head);
  const pl = testTranslate("pl");
  const { title, description } = STATIC_PAGES["/"].copy;
  assert.notStrictEqual(pl(title), title);
  assert.include(html, pl(title));
  assert.include(html, pl(description));
  assert.include(html, `Remi Forge ● ${pl(title)}`);
  assert.include(html, '"content":"pl_PL"');
  assert.include(html, "https://www.remiforge.dev/index.md");
  assert.deepStrictEqual(
    [...head.links].sort((left, right) => left.rel.localeCompare(right.rel)).map(({ rel }) => rel),
    ["alternate", "canonical"]
  );

  const contact = contactHead({ ...testLocalizer("pl") });
  assert.strictEqual(contact.links.find(({ type }) => type === "text/markdown")?.href, "https://www.remiforge.dev/contact.md");
});

it("the experience graph names the same image as its social card and claims no date it cannot substantiate", () => {
  const head = experienceHead({ experience: samplePortfolio, ...testLocalizer("en") });
  const graph = graphOf(head.scripts?.[0]?.children);
  const ogImage = tagContent(metaOf(head), "property", "og:image");

  assert.deepStrictEqual(nodeOf(graph, "WebPage")?.primaryImageOfPage, { "@type": "ImageObject", url: ogImage, width: 1600, height: 900 });
  assert.deepStrictEqual(nodeOf(graph, "SoftwareSourceCode")?.publisher, { "@id": "https://www.remiforge.dev/#publisher" });
  assert.notInclude(JSON.stringify(graph), "startDate");
  assert.notInclude(JSON.stringify(graph), "endDate");
});

it("the two error heads are localized and publish no structured data", () => {
  for (const language of ["en", "pl"] as const) {
    const localize = testTranslate(language);
    for (const head of [notFoundHead(testLocalizer(language)), unavailableHead("/contact", testLocalizer(language))]) {
      assert.deepStrictEqual(head.scripts, []);
      assert.include(JSON.stringify(head.meta), `"content":"${NOINDEX_FOLLOW}"`);
    }

    const notFound = notFoundHead(testLocalizer(language));
    assert.include(JSON.stringify(notFound.meta), JSON.stringify({ title: BRANDED_TITLE(localize(NOT_FOUND_COPY.title)) }));
    assert.include(JSON.stringify(notFound.meta), JSON.stringify({ name: "description", content: localize(NOT_FOUND_COPY.description) }));

    const unavailable = unavailableHead("/contact", testLocalizer(language));
    assert.strictEqual(unavailable.links?.[0]?.href, "https://www.remiforge.dev/contact");
    assert.strictEqual(unavailable.links?.[0]?.rel, "canonical");
    assert.include(JSON.stringify(unavailable.meta), JSON.stringify({ title: BRANDED_TITLE(localize(UNAVAILABLE_COPY.title)) }));
    assert.include(JSON.stringify(unavailable.meta), JSON.stringify({ name: "description", content: localize(UNAVAILABLE_COPY.description) }));
  }

  // The fallback copy is dictionary source, so a Polish document cannot fall back to English
  assert.notInclude(JSON.stringify(notFoundHead(testLocalizer("pl")).meta), "Not Found");
  assert.notInclude(JSON.stringify(unavailableHead("/contact", testLocalizer("pl")).meta), "Page unavailable");
});

it("hostile narrative text cannot break out of the JSON-LD script tag", () => {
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
