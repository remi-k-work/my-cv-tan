import { assert, it } from "@effect/vitest";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, HeadContent, isRedirect, RouterContextProvider } from "@tanstack/react-router";
import { Effect, Option } from "effect";
import { getTranslationsSnapshot, GTProvider } from "gt-tanstack-start";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vite-plus/test";
import { Route as RootRoute } from "@/routes/__root";
import { Route as IndexRoute } from "@/routes/{-$slug}";
import { Route as EducationRoute } from "@/routes/education";
import { Route as ContactRoute } from "@/routes/contact";
import { Route as LegacyExperienceRoute } from "@/routes/exp.$";
import { Route as LegacyExperienceIndexRoute } from "@/routes/exp.index";
import { absoluteUrl, experiencePath } from "@/domain/urls";
import { BRANDED_TITLE, HOME_URL } from "@/domain/site";
import { HOME_PATH, STATIC_PAGES } from "@/domain/pages";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { pageHighlights, sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { loadIndex, type PageData, type PageState } from "@/loaders/pages";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { pageHead } from "@/features/document-head/domain/page-head";
import { experiencePageAddress } from "@/domain/experience-address";
import { experiencePageProjection } from "@/features/experience/domain/page-projection";
import { headTitle, metaContent } from "@/testing/head";
import { AtomRegistryProvider } from "@/ui/atom-registry-provider";
import type { MatchChain, PageHead, RouteStatus } from "@/features/document-head/domain/route-head";

await initializeTranslations();

interface HeadRoute {
  readonly options: {
    readonly head?: (context: never) => unknown;
  };
}

interface ComponentRoute extends HeadRoute {
  readonly options: HeadRoute["options"] & { readonly component?: ComponentType };
  useLoaderData: () => unknown;
}

interface HeadInput {
  readonly loaderData: unknown;
  readonly params?: { readonly slug?: string };
  readonly matchStatus?: RouteStatus;
  readonly language?: unknown;
}

const headOf = async (route: HeadRoute, { loaderData, params = {}, matchStatus = "success", language = "pl" }: HeadInput): Promise<PageHead> => {
  const head = route.options.head;
  if (head === undefined) throw new Error("Route must declare head()");

  const matches: MatchChain = [
    { loaderData: { language }, status: "success" },
    { loaderData, status: matchStatus },
  ];

  return (await head({ loaderData, matches, params } as never)) as PageHead;
};

const renderRoute = async (route: ComponentRoute, loaderData: unknown, locale: "en" | "pl"): Promise<string> => {
  const component = route.options.component;
  if (component === undefined) throw new Error("Route must declare a component");

  const useLoaderData = vi.spyOn(route, "useLoaderData").mockReturnValue(loaderData);
  try {
    const page = createElement(component);
    const content = createElement(AtomRegistryProvider, null, page);
    return renderToStaticMarkup(createElement(GTProvider, { locale, translations: await getTranslationsSnapshot(locale) }, content));
  } finally {
    useLoaderData.mockRestore();
  }
};

it("the index route builds home and detail heads from their respective loader payloads", async () => {
  const home = await headOf(IndexRoute, {
    loaderData: {
      type: "overview",
      randomPageHighlights: pageHighlights,
      experienceList: [samplePortfolio],
    },
  });

  assert.strictEqual(metaContent(home, "property", "og:locale"), "pl_PL");
  assert.strictEqual(metaContent(home, "name", "robots"), INDEXABLE_ROBOTS);
  assert.strictEqual(home.links.find(({ rel }) => rel === "canonical")?.href, HOME_URL);
  assert.strictEqual(headTitle(home), BRANDED_TITLE(testTranslate("pl")(STATIC_PAGES[HOME_PATH].title)));

  const detail = await headOf(IndexRoute, {
    loaderData: { type: "experience", experience: samplePortfolio },
    params: { slug: samplePortfolio.slug },
  });

  assert.strictEqual(metaContent(detail, "property", "og:type"), "article");
  assert.strictEqual(metaContent(detail, "property", "og:locale"), "pl_PL");
  assert.strictEqual(detail.links.find(({ rel }) => rel === "canonical")?.href, absoluteUrl(experiencePath(samplePortfolio.slug)));
});

it("the index loader's Page state publishes home and Experience heads through the route", async () => {
  const source: PageData = {
    randomPageHighlights: Effect.succeedSome(pageHighlights),
    experienceList: Effect.succeedSome([sampleEmployment, samplePortfolio]),
    educationList: Effect.succeedSome(sampleEducation),
  };
  const homeState: PageState = await Effect.runPromise(loadIndex(source, Option.none()));
  const detailState: PageState = await Effect.runPromise(loadIndex(source, Option.some(sampleEmployment.slug)));

  const home = await headOf(IndexRoute, { loaderData: homeState });
  const detail = await headOf(IndexRoute, { loaderData: detailState, params: { slug: sampleEmployment.slug } });

  assert.strictEqual(headTitle(home), BRANDED_TITLE(testTranslate("pl")(STATIC_PAGES[HOME_PATH].title)));
  assert.strictEqual(metaContent(home, "property", "og:type"), "website");
  assert.strictEqual(home.links.find(({ rel }) => rel === "canonical")?.href, HOME_URL);
  assert.strictEqual(headTitle(detail), BRANDED_TITLE(experiencePageProjection(sampleEmployment, testLocalizer("pl")).title));
  assert.strictEqual(metaContent(detail, "property", "og:type"), "article");
  assert.strictEqual(detail.links.find(({ rel }) => rel === "canonical")?.href, absoluteUrl(experiencePath(sampleEmployment.slug)));
});

it("the education route binds its loader data to the localized page head", async () => {
  const head = await headOf(EducationRoute, {
    loaderData: { type: "education", randomPageHighlights: pageHighlights, educationList: sampleEducation },
  });

  assert.strictEqual(metaContent(head, "property", "og:locale"), "pl_PL");
  assert.strictEqual(head.links.find(({ rel }) => rel === "canonical")?.href, absoluteUrl("/education"));
  assert.include(JSON.stringify(head.meta), "Pratt Institute");
});

it("TanStack's merged document head lets the page replace conservative root metadata", async () => {
  const root = createRootRoute({
    loader: () => ({ language: "pl" as const }),
    head: (context) => RootRoute.options.head!(context as never),
  });
  const contact = createRoute({
    getParentRoute: () => root,
    path: "/contact",
    loader: () => ({ type: "contact", randomPageHighlights: pageHighlights }),
    head: (context) => ContactRoute.options.head!(context as never),
  });
  const router = createRouter({
    routeTree: root.addChildren([contact]),
    history: createMemoryHistory({ initialEntries: ["/contact"] }),
  });

  await router.load();
  const markup = renderToStaticMarkup(createElement(RouterContextProvider, { router } as never, createElement(HeadContent)));
  const title = BRANDED_TITLE(testTranslate("pl")(STATIC_PAGES["/contact"].title));

  assert.strictEqual((markup.match(/<meta name="robots"/g) ?? []).length, 1);
  assert.include(markup, `<meta name="robots" content="${INDEXABLE_ROBOTS}"`);
  assert.notInclude(markup, NOINDEX_FOLLOW);
  assert.strictEqual((markup.match(/<title>/g) ?? []).length, 1);
  assert.include(markup, `<title>${title}</title>`);
  assert.strictEqual((markup.match(/<link rel="canonical"/g) ?? []).length, 1);
  assert.include(markup, `<link rel="canonical" href="${absoluteUrl("/contact")}"`);
  assert.strictEqual((markup.match(/<script type="application\/ld\+json">/g) ?? []).length, 1);
});

it("TanStack safely renders native JSON-LD entries without losing structured content", async () => {
  const maliciousText = "</script><script>alert(1)</script>&>\u2028";
  const root = createRootRoute({ loader: () => ({ language: "en" as const }) });
  const detail = createRoute({
    getParentRoute: () => root,
    path: "/sample-role",
    head: () =>
      pageHead({
        type: "experience",
        experience: { ...sampleEmployment, txt: maliciousText },
        address: experiencePageAddress(sampleEmployment.slug),
        ...testLocalizer("en"),
      }) as never,
  });
  const router = createRouter({ routeTree: root.addChildren([detail]), history: createMemoryHistory({ initialEntries: ["/sample-role"] }) });

  await router.load();
  const markup = renderToStaticMarkup(createElement(RouterContextProvider, { router } as never, createElement(HeadContent)));
  const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(markup)?.[1];

  assert.isDefined(json);
  assert.notInclude(markup, maliciousText);
  assert.include(JSON.stringify(JSON.parse(json ?? "{}")), maliciousText.replace(/\s+/gu, " ").trim());
});

it("static routes render the localized H1 published by their page head", async () => {
  const cases = [
    {
      route: IndexRoute,
      input: { loaderData: { type: "overview", randomPageHighlights: pageHighlights, experienceList: [] } },
      eyebrow: pageHighlights[HOME_PATH].eyebrow,
    },
    {
      route: EducationRoute,
      input: { loaderData: { type: "education", randomPageHighlights: pageHighlights, educationList: sampleEducation } },
      eyebrow: pageHighlights["/education"].eyebrow,
    },
    {
      route: ContactRoute,
      input: { loaderData: { type: "contact", randomPageHighlights: pageHighlights } },
      eyebrow: pageHighlights["/contact"].eyebrow,
    },
  ] as const;

  for (const { route, input, eyebrow } of cases) {
    const [head, markup] = await Promise.all([headOf(route, input), renderRoute(route, input.loaderData, "pl")]);
    const title = metaContent(head, "property", "og:title");
    const visibleTitle = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(markup)?.[1] ?? "";

    assert.isDefined(title);
    assert.include(visibleTitle, title ?? "");
    assert.notInclude(visibleTitle, eyebrow);
    assert.include(markup, eyebrow);
  }
});

it("every HTML route fails closed with its own canonical and no stale content", async () => {
  const slug = "role (senior) & more";
  const homeData = { type: "overview", randomPageHighlights: pageHighlights, experienceList: [samplePortfolio] } as const;
  const cases = [
    { route: IndexRoute, loaderData: homeData, params: {}, canonical: HOME_URL },
    { route: IndexRoute, loaderData: homeData, params: { slug }, canonical: absoluteUrl(experiencePath(slug)) },
    {
      route: EducationRoute,
      loaderData: { type: "education", randomPageHighlights: pageHighlights, educationList: sampleEducation },
      params: {},
      canonical: absoluteUrl("/education"),
    },
    { route: ContactRoute, loaderData: { type: "contact", randomPageHighlights: pageHighlights }, params: {}, canonical: absoluteUrl("/contact") },
  ] as const;

  for (const { route, loaderData, params, canonical } of cases) {
    const head = await headOf(route, { loaderData, params, matchStatus: "error" });

    assert.strictEqual(metaContent(head, "name", "robots"), NOINDEX_FOLLOW, canonical);
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: canonical }], canonical);
    assert.isFalse(
      head.meta.some((tag) => "script:ld+json" in tag),
      canonical
    );
    assert.notInclude(JSON.stringify(head), samplePortfolio.role, canonical);
  }
});

it("every HTML route's success head cites the same canonical as its Unavailable fallback", async () => {
  const homeData = { type: "overview", randomPageHighlights: pageHighlights, experienceList: [samplePortfolio] } as const;
  // The loaded Experience and the requested slug differ on purpose: the route address must win for both heads.
  const requestedSlug = "requested-role";
  const cases = [
    { label: "home", route: IndexRoute, input: { loaderData: homeData, params: {} }, canonical: HOME_URL },
    {
      label: "experience",
      route: IndexRoute,
      input: { loaderData: { type: "experience", experience: samplePortfolio }, params: { slug: requestedSlug } },
      canonical: absoluteUrl(experiencePath(requestedSlug)),
    },
    {
      label: "education",
      route: EducationRoute,
      input: { loaderData: { type: "education", randomPageHighlights: pageHighlights, educationList: sampleEducation }, params: {} },
      canonical: absoluteUrl("/education"),
    },
    {
      label: "contact",
      route: ContactRoute,
      input: { loaderData: { type: "contact", randomPageHighlights: pageHighlights }, params: {} },
      canonical: absoluteUrl("/contact"),
    },
  ] as const;

  for (const { label, route, input, canonical } of cases) {
    const success = await headOf(route, input);
    const fallback = await headOf(route, { ...input, matchStatus: "error" });
    const successCanonical = success.links.find(({ rel }) => rel === "canonical")?.href;
    const fallbackCanonical = fallback.links.find(({ rel }) => rel === "canonical")?.href;

    assert.strictEqual(successCanonical, canonical, `${label} success canonical`);
    assert.strictEqual(fallbackCanonical, successCanonical, `${label} fallback agrees with success`);
  }
});

it("legacy experience routes permanently redirect to the canonical home URL", () => {
  for (const route of [LegacyExperienceRoute, LegacyExperienceIndexRoute]) {
    // The two route generics have different loader unions; both legacy loaders are synchronous and argument-free here.
    const loader = route.options.loader as unknown as ((context: never) => unknown) | undefined;
    if (loader === undefined) throw new Error("Legacy route must declare a loader");

    let thrown: unknown;
    try {
      loader({} as never);
    } catch (error) {
      thrown = error;
    }

    assert.isTrue(isRedirect(thrown));
    if (!isRedirect(thrown)) continue;
    assert.strictEqual(thrown.status, 301);
    const options = thrown.options as { readonly to?: unknown; readonly params?: unknown };
    assert.strictEqual(options.to, "/{-$slug}");
    assert.deepStrictEqual(options.params, { slug: undefined });
  }
});

it("the root route publishes response headers for the language negotiated by its loader", async () => {
  const headers = RootRoute.options.headers;
  if (headers === undefined) throw new Error("Root route must declare headers()");

  const result = await headers({
    matches: [
      { loaderData: { language: "pl" }, status: "success" },
      { loaderData: {}, status: "success" },
    ],
  } as never);

  assert.strictEqual(result?.["Content-Language"], "pl");
  assert.strictEqual(result?.["Cache-Control"], "private, no-cache");
  assert.strictEqual(result?.Vary, "Cookie, Accept-Language");
  assert.strictEqual(result?.["X-Content-Type-Options"], "nosniff");
  assert.strictEqual(result?.["X-Robots-Tag"], INDEXABLE_ROBOTS);
  assert.include(result?.Link ?? "", "https://www.remiforge.dev/llms.txt");
});

it("the root HTTP robots directive stays noindex for error documents", async () => {
  const headers = RootRoute.options.headers;
  if (headers === undefined) throw new Error("Root route must declare headers()");

  for (const matches of [
    [],
    [{ loaderData: { language: "pl" }, status: "success" }],
    [{ loaderData: { language: "pl" }, status: "success" }, { status: "success" }],
    [{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }],
    [{ loaderData: { language: "pl" }, status: "success" }, { status: "error" }],
    [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }],
  ]) {
    const result = await headers({ matches } as never);
    assert.strictEqual(result?.["X-Robots-Tag"], NOINDEX_FOLLOW);
  }
});
