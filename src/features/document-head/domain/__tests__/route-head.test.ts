import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { pageAddress } from "@/domain/page-addresses";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { headTitle, metaContent } from "@/testing/head";
import { headLanguage, headRobots, rootHead, routeHead } from "../route-head";
import { BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, UNAVAILABLE_COPY } from "@/domain/site";

await initializeTranslations();

const addressOf = (path: string) => pageAddress(path, `${path}.md`);

it("rootHead publishes localized conservative metadata and replaces its identity for not-found matches", () => {
  const translate = testTranslate("pl");
  const siteHead = rootHead([], testLocalizer("pl"));

  assert.strictEqual(headTitle(siteHead), BRANDED_TITLE(translate(HOME_TITLE)));
  assert.strictEqual(metaContent(siteHead, "name", "description"), translate(SITE_DESCRIPTION));
  assert.strictEqual(metaContent(siteHead, "name", "robots"), NOINDEX_FOLLOW);
  assert.isFalse(siteHead.meta.some((tag) => "script:ld+json" in tag));

  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const fallback = rootHead([{ loaderData: { language: "pl" }, status: "success" }, marker], testLocalizer("pl"));

    assert.strictEqual(headTitle(fallback), BRANDED_TITLE(translate(NOT_FOUND_COPY.title)));
    assert.strictEqual(metaContent(fallback, "name", "description"), translate(NOT_FOUND_COPY.description));
    assert.strictEqual(metaContent(fallback, "name", "robots"), NOINDEX_FOLLOW);
    assert.isFalse(fallback.links.some(({ rel }) => rel === "canonical"));
  }
});

it("routeHead fails closed on unresolved/error chains and delegates 404s to root", () => {
  const failingChains = [
    { loaderData: undefined, matches: [] as const, address: addressOf("/contact"), language: "en" as const },
    {
      loaderData: null,
      matches: [{ loaderData: { language: "pl" }, status: "success" }] as const,
      address: addressOf("/missing"),
      language: "pl" as const,
    },
    {
      loaderData: { stale: "data" },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }] as const,
      address: addressOf("/contact"),
      language: "pl" as const,
    },
  ];

  for (const { loaderData, matches, address, language } of failingChains) {
    let builderCalled = false;
    const head = routeHead(
      {
        loaderData,
        matches,
        address,
        build: () => {
          builderCalled = true;
          return { meta: [], links: [] };
        },
      },
      testLocalizer(language)
    );
    const translate = testTranslate(language);
    assert.isFalse(builderCalled);
    assert.strictEqual(headTitle(head), BRANDED_TITLE(translate(UNAVAILABLE_COPY.title)));
    assert.strictEqual(metaContent(head, "name", "description"), translate(UNAVAILABLE_COPY.description));
    assert.strictEqual(metaContent(head, "name", "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(headRobots(matches), metaContent(head, "name", "robots"));
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: address.canonical }]);
    assert.isFalse(head.meta.some((tag) => "script:ld+json" in tag));
  }

  const notFound = routeHead(
    {
      loaderData: { stale: "data" },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }],
      address: addressOf("/missing"),
      build: () => ({ meta: [], links: [] }),
    },
    testLocalizer("pl")
  );
  assert.deepStrictEqual(notFound, { meta: [], links: [] });
});

it("successful leaf data publishes the same indexable directive in HTML and HTTP, including through loader-less layouts", () => {
  const matches = [{ loaderData: { language: "en" }, status: "success" }, { status: "success" }, { loaderData: { ready: true }, status: "success" }] as const;
  const address = addressOf("/contact");
  let builtAddress: typeof address | undefined;
  const head = routeHead(
    {
      loaderData: { ready: true },
      matches,
      address,
      build: (_data, _localizer, receivedAddress) => {
        builtAddress = receivedAddress;
        return { meta: [{ name: "robots", content: INDEXABLE_ROBOTS }], links: [] };
      },
    },
    testLocalizer("en")
  );

  assert.strictEqual(builtAddress, address);
  assert.strictEqual(headRobots(matches), INDEXABLE_ROBOTS);
  assert.strictEqual(metaContent(head, "name", "robots"), headRobots(matches));
});

it("headLanguage resolves only the root loader locale", () => {
  assert.strictEqual(headLanguage([{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }]), "pl");
  assert.strictEqual(headLanguage([{ loaderData: { language: "de" } }]), "en");
  assert.strictEqual(headLanguage([]), "en");
});
