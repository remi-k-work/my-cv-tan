import { assert, it } from "@effect/vitest";
import { AUTHOR_URL, PUBLISHER_URL, SITE_DESCRIPTION, SITE_NAME } from "@/domain/site";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { headLanguage, headRobots } from "../helpers";
import { rootHead, routeHead } from "../route-heads";
import { globalSocialImage, socialMeta } from "../social";
import { LANGUAGE, metaTagsOf, tagContent } from "./readers";
import type { PageHead, SocialMetaInput } from "../models";

await initializeTranslations();

const pageHeadFromInput = (title: string, language: "en" | "pl"): PageHead => ({
  meta: [
    { title: `Remi Forge ● ${title}` },
    { name: "robots", content: INDEXABLE_ROBOTS },
    { property: "og:locale", content: language === "pl" ? "pl_PL" : "en_US" },
  ],
  links: [{ rel: "canonical", href: "https://www.remiforge.dev/" }],
  scripts: [],
});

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

it("socialMeta publishes Open Graph, alternate locales, Twitter Cards, and article attribution", () => {
  const input: SocialMetaInput = {
    title: "Headline",
    description: "Description.",
    canonical: "https://www.remiforge.dev/test",
    image: {
      src: "https://www.remiforge.dev/images/01-a.webp",
      mime: "image/webp",
      width: 1600,
      height: 900,
      alt: "Screenshot of Full-Stack Developer",
    },
    language: LANGUAGE,
  };

  const enTags = metaTagsOf(socialMeta(input));
  assert.strictEqual(tagContent(enTags, "property", "og:site_name"), SITE_NAME);
  assert.strictEqual(tagContent(enTags, "property", "og:locale"), "en_US");
  assert.deepStrictEqual(
    enTags.filter((tag) => tag.property === "og:locale:alternate").map((tag) => tag.content),
    ["pl_PL"]
  );
  assert.notInclude(JSON.stringify(enTags), "article:author");
  assert.strictEqual(tagContent(enTags, "name", "twitter:card"), "summary_large_image");

  const articleTags = metaTagsOf(socialMeta({ ...input, language: "pl", ogType: "article", articleSection: "employment" }));
  assert.strictEqual(tagContent(articleTags, "property", "og:locale"), "pl_PL");
  assert.deepStrictEqual(
    articleTags.filter((tag) => tag.property === "og:locale:alternate").map((tag) => tag.content),
    ["en_US"]
  );
  assert.strictEqual(tagContent(articleTags, "property", "article:author"), AUTHOR_URL);
  assert.strictEqual(tagContent(articleTags, "property", "article:publisher"), PUBLISHER_URL);
  assert.strictEqual(tagContent(articleTags, "property", "article:section"), "employment");
  assert.strictEqual(globalSocialImage(testTranslate("pl")).alt, "Kolaż portfolio przedstawiający umiejętności tworzenia stron i zrzuty projektów");
});
