import { assert, it } from "@effect/vitest";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  HeadContent,
  isRedirect,
  RouterContextProvider,
  RouterProvider,
} from "@tanstack/react-router";
import { Array, Effect, HashSet, Option, String, pipe } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { RegistryContext } from "@effect/atom-react";
import { msg } from "gt-i18n";
import { GTProvider } from "gt-react";
import { initializeGT as initializeGTForTesting } from "gt-react/testing";
import { createElement, type ComponentType, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vite-plus/test";
import { Route as RootRoute } from "@/routes/__root";
import { Route as IndexRoute } from "@/routes/{-$slug}";
import { Route as EducationRoute } from "@/routes/education";
import { Route as ContactRoute } from "@/routes/contact";
import { Route as LegacyExperienceRoute } from "@/routes/exp.$";
import { Route as LegacyExperienceIndexRoute } from "@/routes/exp.index";
import { absoluteUrl } from "@/domain/urls";
import { SITE_LANGUAGES, type SiteLanguage } from "@/domain/language";
import { BRANDED_TITLE, HOME_URL } from "@/domain/site";
import { STATIC_PAGES } from "@/domain/pages";
import { HOME_PATH } from "@/domain/page-paths";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { pageHighlights, sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { loadContact, loadEducation, loadIndex } from "@/loaders/pages";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { indexablePageHead } from "@/features/document-head/domain/page-head";
import { experiencePageAddress } from "@/domain/experience-address";
import { experiencePageReference } from "@/features/experience/domain/page-projection";
import { canonicalHref, graphOf, headTitle, isStructuredDataTag, metaContent, twinHref } from "@/testing/head";
import { AtomRegistryProvider } from "@/ui/atom-registry-provider";
import { ExperienceModalDetails, ExperiencePageDetails } from "@/features/experience/ui/experience-details";
import { Manuscript } from "@/features/typewriter/ui/manuscript";
import { AnimatedParagraph, Typewriter } from "@/features/typewriter/ui/typewriter";
import { Captcha } from "@/features/captcha/ui/captcha";
import { Dot } from "@/features/experience/ui/experience-slider/buttons/dot";
import { SlideHeader } from "@/features/experience/ui/experience-slider/slide/header";
import type { Experience } from "@/features/experience/domain/models";
import type { MatchChain } from "@/features/document-head/domain/route-page-facts";
import type { PageHead } from "@/domain/page-head";
import type { SharedGTProviderProps } from "gt-react";
import en from "../../_gt/en.json";
import pl from "../../_gt/pl.json";
import gtConfig from "../../../gt.config.json";
import type { PageData } from "@/features/data/domain/page-data";

await initializeTranslations();

// The committed dictionaries are the render source for both locales, while each render initializes
// GT's condition store and provider for the locale under test
const TRANSLATIONS = { en, pl } as unknown as SharedGTProviderProps["translations"];
const initializeRouteSurface = (locale: SiteLanguage) => {
  initializeGTForTesting({ ...gtConfig, locale, translations: TRANSLATIONS });
};

const availableSource: PageData = {
  randomPageHighlights: Effect.succeedSome(pageHighlights),
  experienceList: Effect.succeedSome([sampleEmployment]),
  educationList: Effect.succeedSome(sampleEducation),
};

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
  readonly matchStatus?: MatchChain[number]["status"];
  readonly language?: unknown;
}

const matchesOf = ({ loaderData, params = {}, matchStatus = "success", language = "pl" }: HeadInput, routeId?: string): MatchChain => {
  const identity = pipe(
    Option.fromNullishOr(routeId),
    Option.match({
      onNone: () => ({}),
      onSome: (id) => ({ routeId: id, fullPath: id }),
    })
  );

  return [
    { loaderData: { language }, status: "success" },
    { ...identity, loaderData, params, status: matchStatus },
  ];
};

const routeIdsByRoute = new WeakMap<object, string>([
  [IndexRoute, "/{-$slug}"],
  [EducationRoute, "/education"],
  [ContactRoute, "/contact"],
]);

const headOf = async (route: HeadRoute, input: HeadInput): Promise<PageHead> => {
  const head = route.options.head;
  if (head === undefined) throw new Error("Route must declare head()");

  const routeId = routeIdsByRoute.get(route);
  if (routeId === undefined) throw new Error("Route must carry a page route identity");
  const { loaderData, params = {} } = input;
  return (await head({ loaderData, matches: matchesOf(input, routeId), params } as never)) as PageHead;
};

const headersOf = async (input: HeadInput) => {
  const headers = RootRoute.options.headers;
  if (headers === undefined) throw new Error("Root route must declare headers()");

  // Response headers are part of the route's publication contract; a response without them is a test failure
  return Option.getOrThrowWith(
    Option.fromNullishOr(await headers({ matches: matchesOf(input) } as never)),
    () => new Error("Root route must publish response headers")
  );
};

// Counts every match of a global pattern in the rendered markup
const matchCount = (markup: string, pattern: RegExp) => Array.length(Array.fromIterable(String.matchAll(markup, pattern)));

// Matches the opening tag of a Manuscript prose paragraph, excluding header copy
const PROSE_PARAGRAPH_OPEN = /<p[^>]*class="[^"]*\bmx-auto\b[^"]*"[^>]*>/;

// Matches the shared Manuscript rhythm wrapper: 12 px mobile gaps and 16 px from sm up
const MANUSCRIPT_RHYTHM_WRAPPER = /<div[^>]*class="[^"]*\bspace-y-3\b[^"]*\bsm:space-y-4\b[^"]*"[^>]*>([\s\S]*?)<\/div>/;

// Matches the inline nowrap span binding a static Paragraph's final two words
const NOWRAP_TAIL_SPAN = /<span[^>]*\bwhitespace-nowrap\b[^>]*>([^<]*)<\/span>/;

// Matches the inner markup of a Manuscript prose paragraph, including the optional nowrap tail span
const PROSE_PARAGRAPH_CONTENT = new RegExp(`${PROSE_PARAGRAPH_OPEN.source}([\\s\\S]*?)</p>`, "g");

// Reads the inner markup of each Manuscript prose paragraph, excluding header copy
const proseParagraphContents = (markup: string) =>
  pipe(
    String.matchAll(markup, PROSE_PARAGRAPH_CONTENT),
    Array.fromIterable,
    Array.map(([, content]) => content)
  );

// Reads the Manuscript prose paragraphs' text across the nowrap tail span, excluding header copy
const proseParagraphs = (markup: string) =>
  pipe(
    proseParagraphContents(markup),
    Array.map((content) => pipe(content, String.replace(new RegExp(NOWRAP_TAIL_SPAN.source, "g"), "$1")))
  );

// Reads the complete prose paragraph elements, attributes included, so tests can inspect their markup
const proseParagraphElements = (markup: string) =>
  pipe(
    String.matchAll(markup, new RegExp(`${PROSE_PARAGRAPH_OPEN.source}[\\s\\S]*?</p>`, "g")),
    Array.fromIterable,
    Array.map(([element]) => element)
  );

// Asserts a rendered markup carries only plain, fully visible Manuscript paragraphs with no animation machinery
const assertPlainManuscript = (markup: string, expectedParagraphs: ReadonlyArray<string>) => {
  const paragraphs = proseParagraphs(markup);
  assert.deepStrictEqual(paragraphs, expectedParagraphs);
  if (Array.isReadonlyArrayNonEmpty(expectedParagraphs)) {
    const wrapper = Option.getOrThrowWith(
      pipe(
        String.match(markup, MANUSCRIPT_RHYTHM_WRAPPER),
        Option.map(([, content]) => content)
      ),
      () => new Error("The Manuscript must render inside the shared vertical-rhythm wrapper")
    );
    assert.strictEqual(matchCount(markup, new RegExp(MANUSCRIPT_RHYTHM_WRAPPER.source, "g")), 1);
    assert.deepStrictEqual(proseParagraphs(wrapper), paragraphs);
  }
  assert.notInclude(markup, "animate-cursor-blink");
  for (const paragraph of proseParagraphElements(markup)) {
    assert.notInclude(paragraph, "opacity-0");
    assert.notInclude(paragraph, "grid");
    assert.notInclude(paragraph, "animate-cursor-blink");
    assert.notInclude(paragraph, "aria-hidden");
    assert.notInclude(paragraph, "▋");
    assert.notInclude(paragraph, "min-h-12");
    assert.notInclude(paragraph, "sm:min-h-auto");
  }
};

const renderWithGT = (locale: SiteLanguage, content: ReactElement): string => {
  initializeRouteSurface(locale);
  return renderToStaticMarkup(createElement(GTProvider, { locale, translations: TRANSLATIONS }, createElement(AtomRegistryProvider, null, content)));
};

const experiencePageElement = (experience: Experience) => createElement(ExperiencePageDetails, { experience, heading: experience.role });
const experienceModalElement = (experience: Experience) => createElement(ExperienceModalDetails, { experience });
const renderExperiencePage = (experience: Experience) => renderWithGT("en", experiencePageElement(experience));
const renderExperienceModal = (experience: Experience) => renderWithGT("en", experienceModalElement(experience));

const renderRoute = async (route: ComponentRoute, loaderData: unknown, locale: SiteLanguage): Promise<string> => {
  const component = route.options.component;
  if (component === undefined) throw new Error("Route must declare a component");

  const useLoaderData = vi.spyOn(route, "useLoaderData").mockReturnValue(loaderData);
  try {
    return renderWithGT(locale, createElement(component));
  } finally {
    useLoaderData.mockRestore();
  }
};

const minimalRouter = (language: SiteLanguage) => {
  const root = createRootRoute({
    component: RootRoute.options.component,
    loader: () => ({ language }),
  });
  const home = createRoute({ getParentRoute: () => root, path: "/", component: () => null });

  return createRouter({ routeTree: root.addChildren([home]), history: createMemoryHistory({ initialEntries: ["/"] }) });
};

// The overview route renders Link elements inside the slider, so its surface needs the router context
const renderOverviewRoute = async (loaderData: unknown, locale: SiteLanguage): Promise<string> => {
  const component = IndexRoute.options.component;
  if (component === undefined) throw new Error("Index route must declare a component");

  initializeRouteSurface(locale);
  const router = minimalRouter(locale);
  await router.load();
  const useLoaderData = vi.spyOn(IndexRoute, "useLoaderData").mockReturnValue(loaderData);
  try {
    return renderToStaticMarkup(
      createElement(
        GTProvider,
        { locale, translations: TRANSLATIONS },
        createElement(AtomRegistryProvider, null, createElement(RouterContextProvider, { router } as never, createElement(component)))
      )
    );
  } finally {
    useLoaderData.mockRestore();
  }
};

it("the document shell keeps html lang tied to the negotiated site language", async () => {
  const shell = (RootRoute.options as { shellComponent?: ComponentType<{ children?: ReactNode }> }).shellComponent;
  if (shell === undefined) throw new Error("Root route must declare a shell component");

  for (const locale of SITE_LANGUAGES) {
    initializeRouteSurface(locale);
    const useLoaderData = vi.spyOn(RootRoute, "useLoaderData").mockReturnValue({ language: locale });
    try {
      const router = minimalRouter(locale);
      await router.load();
      const markup = renderToStaticMarkup(
        createElement(RouterContextProvider, { router } as never, createElement(shell, null, createElement("main", null, "content")))
      );

      assert.include(markup, `<html lang="${locale}" translate="no">`);
    } finally {
      useLoaderData.mockRestore();
    }
  }
});

it("root chrome renders tagged copy and the simplified language switch in English and Polish", async () => {
  for (const locale of SITE_LANGUAGES) {
    initializeRouteSurface(locale);
    const router = minimalRouter(locale);
    await router.load();
    const markup = renderToStaticMarkup(
      createElement(GTProvider, { locale, translations: TRANSLATIONS }, createElement(AtomRegistryProvider, null, createElement(RouterProvider, { router })))
    );

    const translate = testTranslate(locale);
    const skipLabel = translate("Skip to Main Content");
    const switchLabel = locale === "en" ? translate("Switch to Polish") : translate("Switch to English");
    const navLabel = translate("Primary");
    const skillsLabel = translate("Technical Skills");
    const homeLabel = translate("Home");
    const educationLabel = translate("Education");

    assert.include(markup, `class="skip-link">${skipLabel}</a>`, locale);
    assert.include(markup, `aria-label="${navLabel}"`, locale);
    assert.include(markup, `aria-label="${skillsLabel}"`, locale);
    assert.include(markup, `aria-label="${homeLabel}"`, locale);
    assert.include(markup, `aria-label="${educationLabel}"`, locale);
    assert.include(markup, `title="${switchLabel}"`, locale);
    assert.include(markup, `aria-label="${switchLabel}"`, locale);
    assert.include(markup, locale === "en" ? 'fill="#bd3d44"' : 'fill="#dc143c"', locale);
    assert.match(markup, new RegExp(`<button[^>]*aria-label="${switchLabel}"[^>]*><svg[^>]*class="size-11"[^>]*aria-hidden="true">`), locale);
    assert.notInclude(markup, "rotateY", locale);
    assert.notInclude(markup, "perspective-distant", locale);
  }
});

it("healthy home and Experience routes publish one indexable identity in their head and response headers", async () => {
  const homeState = await Effect.runPromise(loadIndex(availableSource, Option.none()));
  const detailState = await Effect.runPromise(loadIndex(availableSource, Option.some(sampleEmployment.slug)));
  const detailInput = { loaderData: detailState, params: { slug: sampleEmployment.slug } } as const;
  const homeInput = { loaderData: homeState } as const;
  const home = await headOf(IndexRoute, homeInput);
  const detail = await headOf(IndexRoute, detailInput);
  const detailAddress = experiencePageAddress(sampleEmployment.slug);

  assert.strictEqual(headTitle(home), BRANDED_TITLE(testTranslate("pl")(STATIC_PAGES[HOME_PATH].title)));
  assert.strictEqual(metaContent(home, "og:type"), "website");
  assert.strictEqual(headTitle(detail), BRANDED_TITLE(experiencePageReference(sampleEmployment, testLocalizer("pl"), detailAddress).title));
  assert.strictEqual(metaContent(detail, "og:type"), "article");

  for (const { name, head, input, canonical, twin } of [
    { name: "home", head: home, input: homeInput, canonical: HOME_URL, twin: absoluteUrl("/index.md") },
    { name: "Experience", head: detail, input: detailInput, canonical: detailAddress.canonical, twin: detailAddress.twinUrl },
  ] as const) {
    const headers = await headersOf(input);

    assert.strictEqual(metaContent(head, "robots"), INDEXABLE_ROBOTS, name);
    assert.strictEqual(headers["X-Robots-Tag"], INDEXABLE_ROBOTS, name);
    assert.strictEqual(headers["Content-Language"], "pl", name);
    assert.strictEqual(canonicalHref(head), canonical, name);
    assert.strictEqual(twinHref(head), twin, name);
    assert.strictEqual(Array.length(Array.filter(head.links, ({ rel }) => rel === "canonical")), 1, name);
    assert.strictEqual(Array.length(Array.filter(head.meta, isStructuredDataTag)), 1, name);
    assert.isTrue(
      Array.some(graphOf(head), (node) => node["@id"] === canonical),
      `${name} graph names its canonical page`
    );
  }
});

it("the education route binds its loader data to the localized page head", async () => {
  const head = await headOf(EducationRoute, {
    loaderData: await Effect.runPromise(loadEducation(availableSource)),
  });

  assert.strictEqual(metaContent(head, "og:locale"), "pl_PL");
  assert.strictEqual(metaContent(head, "og:locale:alternate"), "en_US");
  assert.strictEqual(canonicalHref(head), absoluteUrl("/education"));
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
    loader: () => Effect.runPromise(loadContact(availableSource)),
    head: (context) => ContactRoute.options.head!(context as never),
  });
  const router = createRouter({
    routeTree: root.addChildren([contact]),
    history: createMemoryHistory({ initialEntries: ["/contact"] }),
  });

  await router.load();
  const markup = renderToStaticMarkup(createElement(RouterContextProvider, { router } as never, createElement(HeadContent)));
  const title = BRANDED_TITLE(testTranslate("pl")(STATIC_PAGES["/contact"].title));

  assert.strictEqual(matchCount(markup, /<meta name="robots"/g), 1);
  assert.include(markup, `<meta name="robots" content="${INDEXABLE_ROBOTS}"`);
  assert.notInclude(markup, NOINDEX_FOLLOW);
  assert.strictEqual(matchCount(markup, /<title>/g), 1);
  assert.include(markup, `<title>${title}</title>`);
  assert.strictEqual(matchCount(markup, /<link rel="canonical"/g), 1);
  assert.include(markup, `<link rel="canonical" href="${absoluteUrl("/contact")}"`);
  assert.strictEqual(matchCount(markup, /<script type="application\/ld\+json">/g), 1);
});

it("TanStack safely renders native JSON-LD entries without losing structured content", async () => {
  const maliciousText = "</script><script>alert(1)</script>&>\u2028";
  const root = createRootRoute({ loader: () => ({ language: "en" as const }) });
  const detail = createRoute({
    getParentRoute: () => root,
    path: "/sample-role",
    head: () =>
      indexablePageHead(testLocalizer("en"), {
        type: "experience",
        experience: { ...sampleEmployment, txt: maliciousText },
        address: experiencePageAddress(sampleEmployment.slug),
      }) as never,
  });
  const router = createRouter({ routeTree: root.addChildren([detail]), history: createMemoryHistory({ initialEntries: ["/sample-role"] }) });

  await router.load();
  const markup = renderToStaticMarkup(createElement(RouterContextProvider, { router } as never, createElement(HeadContent)));
  // TanStack renders the graph as a native JSON-LD script; a head without one is a test failure
  const json = Option.getOrThrowWith(
    pipe(
      String.match(markup, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/),
      Option.map(([, capture]) => capture)
    ),
    () => new Error("The rendered head must publish its Structured-data script")
  );

  assert.notInclude(markup, maliciousText);
  assert.include(JSON.stringify(JSON.parse(json)), String.trim(String.replace(maliciousText, /\s+/gu, " ")));
});

it("static routes render the localized H1 published by their page head", async () => {
  const cases = [
    {
      route: IndexRoute,
      input: { loaderData: { type: "overview", randomPageHighlights: pageHighlights, employment: [], portfolio: [] } },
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
    const title = metaContent(head, "og:title");
    // The visible H1 carries the head's title; a page without an H1 reads as empty copy
    const visibleTitle = pipe(
      String.match(markup, /<h1\b[^>]*>([\s\S]*?)<\/h1>/),
      Option.map(([, capture]) => capture),
      Option.getOrElse(() => "")
    );

    assert.isDefined(title);
    assert.include(
      visibleTitle,
      Option.getOrElse(Option.fromNullishOr(title), () => "")
    );
    assert.notInclude(visibleTitle, eyebrow);
    assert.include(markup, eyebrow);
  }
});

it("education, certificates, captcha, and contact surfaces render localized tagged copy", async () => {
  for (const locale of SITE_LANGUAGES) {
    const translate = testTranslate(locale);
    const education = await renderRoute(EducationRoute, { type: "education", randomPageHighlights: pageHighlights, educationList: sampleEducation }, locale);
    const captcha = renderWithGT(locale, createElement(Captcha));
    const contact = await renderRoute(ContactRoute, { type: "contact", randomPageHighlights: pageHighlights }, locale);

    assert.include(education, translate("My Education"), locale);
    assert.include(education, translate("My Certificates"), locale);
    assert.include(education, `aria-label="${translate("View Certificates PDF")}"`, locale);
    assert.include(captcha, `alt="${translate("Captcha")}"`, locale);
    assert.include(captcha, `aria-label="${translate("Refresh CAPTCHA")}"`, locale);
    assert.include(contact, `alt="${translate("Portrait of Remi")}"`, locale);
    assert.include(contact, `>${translate("Poland")}<`, locale);
  }
});

it("Experience routes render localized helper copy, complete accessible labels, and per-kind non-duplicated screenshot names", async () => {
  const liveExperience = { ...sampleEmployment, liveLink: "https://example.com/live" };
  const videoExperience = { ...samplePortfolio, videoLink: "https://example.com/video" };
  const secondEmployment = { ...liveExperience, slug: "sample-role-two", role: "Second Full-Stack Developer" };
  const secondPortfolio = { ...videoExperience, slug: "sample-project-two", role: "Second Portfolio Project" };
  const homeData = {
    type: "overview",
    randomPageHighlights: pageHighlights,
    employment: [liveExperience, secondEmployment],
    portfolio: [videoExperience, secondPortfolio],
  };
  const detailData = { type: "experience", experience: { ...liveExperience, videoLink: "https://example.com/video" } };
  const portfolioDetailData = { type: "experience", experience: videoExperience };
  const [homeMarkup, detailMarkup, portfolioDetailMarkup] = await Promise.all([
    renderOverviewRoute(homeData, "en"),
    renderRoute(IndexRoute, detailData, "en"),
    renderRoute(IndexRoute, portfolioDetailData, "en"),
  ]);
  const slideHeaderMarkup = renderWithGT("en", createElement(SlideHeader, { experience: liveExperience }));
  const dotMarkup = renderWithGT("en", createElement(Dot, { index: 2, selected: false, onSelect: () => {}, frameLayoutId: "test-frame" }));
  const selectedDotMarkup = renderWithGT("en", createElement(Dot, { index: 2, selected: true, onSelect: () => {}, frameLayoutId: "test-frame" }));
  const liveMarkup = renderExperiencePage(liveExperience);
  const videoMarkup = renderExperiencePage(videoExperience);
  const modalMarkup = renderExperienceModal(liveExperience);
  const portfolioModalMarkup = renderExperienceModal(videoExperience);
  // Detail pages must carry their kind's shared-element name; the modal suppresses it so the slider
  // underneath never mounts a duplicate. Read each name from a rendered detail surface, then relate
  // it to the overview and the matching detail route instead of restating separate literal copies
  const shotNamesOf = (markup: string) =>
    pipe(
      String.matchAll(markup, /view-transition-name:([^";]+)/g),
      Array.fromIterable,
      Array.map(([, name]) => name)
    );
  const shotNameOf = (markup: string, surface: string) =>
    Option.getOrThrowWith(pipe(shotNamesOf(markup), Array.head), () => new Error(`The ${surface} detail surface must carry the shared screenshot name`));
  const employmentShotName = shotNameOf(liveMarkup, "Employment");
  const portfolioShotName = shotNameOf(videoMarkup, "Portfolio project");

  assert.include(homeMarkup, ">Experience<");
  assert.include(homeMarkup, ">Portfolio Projects<");
  assert.include(slideHeaderMarkup, 'title="More Info"');
  assert.include(slideHeaderMarkup, 'aria-label="More Info — Full-Stack Developer, Sample Co"');
  assert.include(dotMarkup, 'title="Go to Slide 3"');
  assert.include(dotMarkup, 'aria-label="Go to Slide 3"');
  assert.include(dotMarkup, 'style="transform:none"');
  assert.include(selectedDotMarkup, 'style="transform:scale(1.25)"');
  assert.include(detailMarkup, '<h1 class="text-xl">Full-Stack Developer at Sample Co</h1>');
  assert.notStrictEqual(employmentShotName, portfolioShotName);
  assert.deepStrictEqual(shotNamesOf(detailMarkup), [employmentShotName]);
  assert.deepStrictEqual(shotNamesOf(portfolioDetailMarkup), [portfolioShotName]);
  assert.notInclude(modalMarkup, "view-transition-name");
  assert.notInclude(portfolioModalMarkup, "view-transition-name");
  assert.deepStrictEqual(shotNamesOf(homeMarkup), [employmentShotName, portfolioShotName]);
  const slideStarts = pipe(
    String.matchAll(homeMarkup, /<div\b[^>]*role="group"[^>]*>/g),
    Array.fromIterable,
    Array.map((match) => Option.getOrThrowWith(Option.fromNullishOr(match.index), () => new Error("Every slide tag must report its position")))
  );
  const slideMarkups = Array.map(slideStarts, (start, index) =>
    homeMarkup.slice(
      start,
      Option.getOrElse(Array.get(slideStarts, index + 1), () => homeMarkup.length)
    )
  );
  assert.deepStrictEqual(Array.map(slideMarkups, shotNamesOf), [[employmentShotName], [], [portfolioShotName], []]);
  assert.include(detailMarkup, ">Skills Used<");
  assert.include(detailMarkup, 'title="Live Link"');
  assert.include(detailMarkup, 'title="GitHub Repo"');
  assert.include(detailMarkup, 'title="Watch Video"');
  assert.include(detailMarkup, 'aria-label="GitHub Repo — Full-Stack Developer, Sample Co"');
  assert.include(detailMarkup, 'aria-label="Full-Stack Developer, Sample Co — Watch Video"');
  assert.include(liveMarkup, 'aria-label="Full-Stack Developer, Sample Co — Live Link"');
  assert.include(videoMarkup, 'aria-label="Full-Stack Developer, Sample Co — Watch Video"');

  const [polishHome, polishDetail] = await Promise.all([renderOverviewRoute(homeData, "pl"), renderRoute(IndexRoute, detailData, "pl")]);
  const polishSlideHeader = renderWithGT("pl", createElement(SlideHeader, { experience: liveExperience }));
  const translate = testTranslate("pl");

  assert.include(polishHome, `>${translate("Experience")}<`);
  assert.include(polishHome, `>${translate("Portfolio Projects")}<`);
  assert.include(polishDetail, `>${translate("Skills Used")}<`);
  assert.include(polishDetail, '<h1 class="text-xl">Full-Stack Developer w Sample Co</h1>');
  assert.include(polishDetail, `title="${translate("Live Link")}"`);
  assert.include(polishDetail, `title="${translate("GitHub Repo")}"`);
  assert.include(polishDetail, `title="${translate("Watch Video")}"`);
  assert.include(polishSlideHeader, `title="${translate("More Info")}"`);
});

it("the Experience screenshot frames publish the head's shared localized description exactly once", async () => {
  const attrValue = (tag: string, name: string) =>
    pipe(
      String.match(tag, new RegExp(`\\s${name}="([^"]*)"`)),
      Option.map(([, value]) => value)
    );
  const frameAlts = (markup: string) =>
    pipe(
      String.matchAll(markup, /<img\b[^>]*>/g),
      Array.fromIterable,
      Array.map(([tag]) => tag),
      Array.filter((tag) =>
        pipe(
          attrValue(tag, "src"),
          Option.exists((src) => String.includes(src, `/images/${sampleEmployment.imageName}-`))
        )
      ),
      Array.map((tag) =>
        pipe(
          attrValue(tag, "alt"),
          Option.getOrThrowWith(() => new Error("Every screenshot frame must declare an alt"))
        )
      )
    );

  for (const locale of SITE_LANGUAGES) {
    // Both surfaces read the same fixture: the head publishes the shared screenshot description as
    // og:image:alt, and the UI frames must carry that one string on the first frame instead of a
    // private copy on every frame; the Polish headline and prefix differ from English, so an
    // unlocalized alt fails this surface
    const head = indexablePageHead(testLocalizer(locale), {
      type: "experience",
      experience: sampleEmployment,
      address: experiencePageAddress(sampleEmployment.slug),
    });
    const headAlt = metaContent(head, "og:image:alt");
    assert.isDefined(headAlt, locale);

    for (const [surfaceName, markup] of [
      ["detail", renderWithGT(locale, experiencePageElement(sampleEmployment))],
      ["modal", renderWithGT(locale, experienceModalElement(sampleEmployment))],
    ] as const) {
      const alts = frameAlts(markup);
      const name = `${surfaceName} ${locale}`;
      assert.strictEqual(Array.length(alts), 3, name);
      assert.strictEqual(alts[0], headAlt, name);
      assert.strictEqual(alts[1], "", name);
      assert.strictEqual(alts[2], "", name);
    }
  }
});

it("overview Experience sliders expose accessible carousel semantics in SSR for both locales", async () => {
  const employment = [
    { ...sampleEmployment, slug: "employer-one", role: "Lead Platform Engineer", company: "Northwind Labs" },
    { ...sampleEmployment, slug: "employer-two", role: "Software Architect", company: "Contoso Systems" },
  ];
  const portfolio = [
    { ...samplePortfolio, slug: "project-one", role: "Analytics Dashboard", company: "Project One" },
    { ...samplePortfolio, slug: "project-two", role: "Design System", company: "Project Two" },
    { ...samplePortfolio, slug: "project-three", role: "Mobile Companion", company: "Project Three" },
  ];
  const loaderData = { type: "overview", randomPageHighlights: pageHighlights, employment, portfolio } as const;
  const singleLoaderData = {
    type: "overview",
    randomPageHighlights: pageHighlights,
    employment: [sampleEmployment],
    portfolio: [samplePortfolio],
  } as const;

  const attrOf = (tag: string, name: string) => Option.map(String.match(tag, new RegExp(`\\s${name}="([^"]*)"`)), ([, value]) => value);
  const attrIs = (tag: string, name: string, expected: string) => pipe(attrOf(tag, name), Option.contains(expected));
  const hasAttr = (tag: string, name: string) => Option.isSome(String.match(tag, new RegExp(`\\s${name}(?:=""|(?=\\s|>))`)));
  const tagsWith = (markup: string, predicate: (tag: string) => boolean) =>
    pipe(
      String.matchAll(markup, /<[a-z]+[^>]*>/g),
      Array.fromIterable,
      Array.map(([tag]) => tag),
      Array.filter(predicate)
    );
  const tagsWithClasses = (markup: string, ...tokens: ReadonlyArray<string>) =>
    tagsWith(markup, (tag) =>
      pipe(
        attrOf(tag, "class"),
        Option.exists((className) => Array.every(tokens, (token) => String.includes(className, token)))
      )
    );
  const matchIndex = (match: RegExpMatchArray) => Option.getOrThrow(Option.fromNullishOr(match.index));
  const isInsideAncestor = (markup: string, position: number, isAncestor: (tag: string) => boolean) =>
    pipe(
      String.matchAll(markup, /<\/?div\b[^>]*>/g),
      Array.fromIterable,
      Array.filter((match) => matchIndex(match) < position),
      Array.reduce<ReadonlyArray<boolean>, RegExpMatchArray>([], (stack, [tag]) =>
        String.startsWith(tag, "</") ? Array.dropRight(stack, 1) : Array.append(stack, isAncestor(tag))
      ),
      Array.some((inside) => inside)
    );
  const isInsideInert = (markup: string, position: number) => isInsideAncestor(markup, position, (tag) => hasAttr(tag, "inert"));

  for (const locale of SITE_LANGUAGES) {
    const markup = await renderOverviewRoute(loaderData, locale);
    const translate = testTranslate(locale);
    const carouselLabel = translate("carousel");
    const isInsideCarouselRegion = (candidateMarkup: string, position: number) =>
      isInsideAncestor(candidateMarkup, position, (tag) => attrIs(tag, "role", "region") && attrIs(tag, "aria-roledescription", carouselLabel));
    const slideLabel = translate("slide");
    const position = (number: number, total: number) => translate(msg`${{ number }} of ${{ total }}`);

    const regionTags = tagsWith(markup, (tag) => attrIs(tag, "role", "region") && attrIs(tag, "aria-roledescription", carouselLabel));
    assert.strictEqual(Array.length(regionTags), 2, locale);

    const headingIds = pipe(
      String.matchAll(markup, /<h[1-6]\b[^>]*\bid="([^"]+)"[^>]*>([^<]*)<\/h[1-6]>/g),
      Array.fromIterable,
      Array.filter(([, , text]) => text === translate("Experience") || text === translate("Portfolio Projects")),
      Array.map(([, id]) => id)
    );
    assert.strictEqual(Array.length(headingIds), 2, locale);
    assert.strictEqual(HashSet.size(HashSet.fromIterable(headingIds)), 2, locale);

    const labelledBy = Array.map(regionTags, (tag) => attrOf(tag, "aria-labelledby"));
    assert.isTrue(Array.every(labelledBy, Option.isSome), locale);
    const labelledByIds = Array.map(labelledBy, Option.getOrThrow);
    assert.strictEqual(HashSet.size(HashSet.fromIterable(labelledByIds)), 2, locale);
    for (const headingId of headingIds) assert.include(labelledByIds, headingId, locale);

    const slideTags = tagsWith(markup, (tag) => attrIs(tag, "role", "group") && attrIs(tag, "aria-roledescription", slideLabel));
    assert.strictEqual(Array.length(slideTags), 5, locale);
    assert.deepStrictEqual(
      Array.map(slideTags, (tag) => pipe(attrOf(tag, "aria-label"), Option.getOrThrow)),
      [position(1, 2), position(2, 2), position(1, 3), position(2, 3), position(3, 3)],
      locale
    );
    assert.deepStrictEqual(
      Array.map(slideTags, (tag) => hasAttr(tag, "inert")),
      [false, true, false, true, true],
      locale
    );
    for (const tag of slideTags) assert.isFalse(hasAttr(tag, "aria-hidden"), locale);

    const slideClasses = Array.map(slideTags, (tag) => pipe(attrOf(tag, "class"), Option.getOrThrow));
    for (const className of slideClasses) {
      const tokens = String.split(className, " ");
      assert.include(tokens, "basis-[86%]", locale);
      assert.include(tokens, "sm:basis-[80%]", locale);
      assert.include(tokens, "transition-[scale,opacity]", locale);
      assert.include(tokens, "duration-400", locale);
      assert.isFalse(
        Array.some(tokens, (token) => String.includes(token, "blur")),
        locale
      );
      assert.isFalse(
        Array.some(tokens, (token) => String.includes(token, "saturate")),
        locale
      );
    }
    assert.deepStrictEqual(
      Array.map(slideClasses, (className) => {
        const tokens = String.split(className, " ");
        return Array.contains(tokens, "scale-[0.94]") && Array.contains(tokens, "opacity-60");
      }),
      [false, true, false, true, true],
      locale
    );
    for (const tag of tagsWith(markup, (tag) => String.startsWith(tag, "<article"))) {
      assert.notInclude(tag, "scale-[0.94]", locale);
      assert.notInclude(tag, "opacity-60", locale);
    }

    for (const experience of Array.appendAll(employment, portfolio)) {
      assert.include(markup, experience.role, locale);
      assert.include(markup, experience.company, locale);
    }

    const slidesContainers = tagsWith(markup, (tag) =>
      pipe(
        attrOf(tag, "class"),
        Option.exists((className) => String.includes(className, "touch-pan-y"))
      )
    );
    assert.strictEqual(Array.length(slidesContainers), 2, locale);
    for (const tag of slidesContainers) assert.isTrue(Option.isNone(attrOf(tag, "aria-live")), locale);

    const dotLists = tagsWith(
      markup,
      (tag) =>
        String.startsWith(tag, "<ul") &&
        pipe(
          attrOf(tag, "class"),
          Option.exists((className) => String.includes(className, "[grid-area:dots]"))
        )
    );
    assert.strictEqual(Array.length(dotLists), 2, locale);
    for (const tag of dotLists) assert.isTrue(Option.isNone(attrOf(tag, "aria-live")), locale);

    const prevNextAreas = pipe(String.matchAll(markup, /<div\b[^>]*\[grid-area:prevnext\][^>]*>([\s\S]*?)<\/div>/g), Array.fromIterable);
    assert.strictEqual(Array.length(prevNextAreas), 2, locale);
    assert.deepStrictEqual(
      Array.map(prevNextAreas, ([, content]) =>
        pipe(
          String.match(content, /<span\b[^>]*\btabular-nums\b[^>]*>([^<]*)<\/span>/),
          Option.map(([, text]) => text),
          Option.getOrThrow
        )
      ),
      ["01 / 02", "01 / 03"],
      locale
    );
    assert.notInclude(markup, "/ 00", locale);

    const scrubberTrackMatches = pipe(
      String.matchAll(markup, /<div\b[^>]*>/g),
      Array.fromIterable,
      Array.filter(([tag]) =>
        pipe(
          attrOf(tag, "class"),
          Option.exists((className) => String.includes(className, "[grid-area:scrubber]"))
        )
      )
    );
    assert.strictEqual(Array.length(scrubberTrackMatches), 2, locale);
    for (const match of scrubberTrackMatches) {
      const [tag] = match;
      assert.isTrue(attrIs(tag, "aria-hidden", "true"), locale);
      assert.isTrue(Option.isNone(attrOf(tag, "role")), locale);
      assert.isTrue(isInsideCarouselRegion(markup, matchIndex(match)), locale);
    }
    const scrubberFills = tagsWithClasses(markup, "origin-left", "bg-accent");
    assert.strictEqual(Array.length(scrubberFills), 2, locale);
    for (const tag of scrubberFills) assert.isTrue(attrIs(tag, "style", "transform:scaleX(0)"), locale);
    for (const tag of regionTags) {
      assert.isTrue(
        pipe(
          attrOf(tag, "class"),
          Option.exists(
            (className) =>
              String.includes(className, "grid-rows-[auto_1fr_auto]") &&
              String.includes(className, "scrubber_scrubber") &&
              String.includes(className, "viewport_viewport") &&
              String.includes(className, "prevnext_dots")
          )
        ),
        locale
      );
    }

    const singleMarkup = await renderOverviewRoute(singleLoaderData, locale);
    const singleCounters = pipe(
      String.matchAll(singleMarkup, /<span\b[^>]*\btabular-nums\b[^>]*>([^<]*)<\/span>/g),
      Array.fromIterable,
      Array.map(([, text]) => text)
    );
    assert.deepStrictEqual(singleCounters, ["01 / 01", "01 / 01"], locale);
    const singleScrubberTracks = tagsWithClasses(singleMarkup, "[grid-area:scrubber]");
    assert.strictEqual(Array.length(singleScrubberTracks), 0, locale);
    for (const tag of tagsWith(singleMarkup, (tag) => attrIs(tag, "role", "region"))) {
      assert.isFalse(
        pipe(
          attrOf(tag, "class"),
          Option.exists((className) => String.includes(className, "scrubber_scrubber"))
        ),
        locale
      );
    }

    const liveRegions = pipe(
      String.matchAll(markup, /<div\b[^>]*>([^<]*)<\/div>/g),
      Array.fromIterable,
      Array.filter((match) => attrIs(match[0], "aria-live", "polite"))
    );
    assert.strictEqual(Array.length(liveRegions), 2, locale);
    assert.deepStrictEqual(
      Array.map(liveRegions, (match) => match[1]),
      [position(1, 2), position(1, 3)],
      locale
    );
    for (const match of liveRegions) {
      assert.isTrue(
        pipe(
          attrOf(match[0], "class"),
          Option.exists((className) => String.includes(className, "sr-only"))
        ),
        locale
      );
      assert.isFalse(isInsideInert(markup, matchIndex(match)), locale);
    }
  }
});

it("both Experience surfaces render sentence-aligned Manuscript paragraphs and SSR carries the complete text", () => {
  const first = "First sentence has enough words to make a readable paragraph.";
  const second = "Second sentence is written long enough to stand apart.";
  const experience = { ...sampleEmployment, txt: `${first} ${second}` };
  const detail = renderExperiencePage(experience);
  const modal = renderExperienceModal(experience);
  const detailParagraphs = proseParagraphs(detail);

  assert.deepStrictEqual(detailParagraphs, [first, second]);
  assert.deepStrictEqual(proseParagraphs(modal), detailParagraphs);
  assert.notInclude(detail, "animate-rise");
  assert.include(modal, "animate-rise");
});

it("the Experience detail surface renders one plain static Manuscript without reading typewriter state", () => {
  const first = "A distinctiveManuscriptMarker sentence long enough to stand alone.";
  const second = "Another manuscript sentence long enough to stand as its own paragraph.";
  const experience = { ...sampleEmployment, txt: `${first} ${second}` };
  const registry = AtomRegistry.make();
  initializeRouteSurface("en");

  try {
    const markup = renderToStaticMarkup(
      createElement(
        GTProvider,
        { locale: "en", translations: TRANSLATIONS },
        createElement(RegistryContext, { value: registry }, experiencePageElement(experience))
      )
    );

    assertPlainManuscript(markup, [first, second]);
    assert.strictEqual(matchCount(markup, /distinctiveManuscriptMarker/g), 1);
    assert.strictEqual(registry.getNodes().size, 0);
  } finally {
    registry.dispose();
  }
});

it("the Experience detail route SSR markup carries the full Manuscript exactly once as plain paragraphs", async () => {
  const first = "A distinctiveManuscriptMarker sentence long enough to stand alone.";
  const second = "Another manuscript sentence long enough to stand as its own paragraph.";
  const experience = { ...sampleEmployment, txt: `${first} ${second}` };
  const markup = await renderRoute(IndexRoute, { type: "experience", experience }, "en");

  assertPlainManuscript(markup, [first, second]);
  assert.strictEqual(matchCount(markup, /distinctiveManuscriptMarker/g), 1);
  assert.notInclude(markup, "animate-rise");
});

it("the default animated Experience surface renders one plain static Manuscript without reading typewriter state", () => {
  const first = "A distinctiveAnimatedManuscriptMarker sentence long enough to stand alone.";
  const second = "Another manuscript sentence long enough to stand as its own paragraph.";
  const experience = { ...sampleEmployment, txt: `${first} ${second}` };
  const registry = AtomRegistry.make();
  initializeRouteSurface("en");

  try {
    const markup = renderToStaticMarkup(
      createElement(
        GTProvider,
        { locale: "en", translations: TRANSLATIONS },
        createElement(RegistryContext, { value: registry }, experienceModalElement(experience))
      )
    );

    assertPlainManuscript(markup, [first, second]);
    assert.strictEqual(matchCount(markup, /distinctiveAnimatedManuscriptMarker/g), 1);
    assert.include(markup, "animate-rise");
    assert.strictEqual(registry.getNodes().size, 0);
  } finally {
    registry.dispose();
  }
});

it("static Manuscript takes the complete Manuscript text and splits its Paragraphs without reading typewriter state", () => {
  const first = "A distinctiveStaticInputMarker sentence long enough to stand alone.";
  const second = "Another manuscript sentence long enough to stand as its own paragraph.";
  const registry = AtomRegistry.make();

  try {
    const markup = renderToStaticMarkup(createElement(RegistryContext, { value: registry }, createElement(Manuscript, { manuscript: `${first} ${second}` })));

    assertPlainManuscript(markup, [first, second]);
    assert.strictEqual(matchCount(markup, /distinctiveStaticInputMarker/g), 1);
    assert.strictEqual(registry.getNodes().size, 0);
  } finally {
    registry.dispose();
  }
});

it("Typewriter takes the complete Manuscript text and SSR renders one plain Manuscript without reading typewriter state", () => {
  const first = "A distinctiveTypewriterInputMarker sentence long enough to stand alone.";
  const second = "Another manuscript sentence long enough to stand as its own paragraph.";
  const registry = AtomRegistry.make();

  try {
    const markup = renderToStaticMarkup(createElement(RegistryContext, { value: registry }, createElement(Typewriter, { manuscript: `${first} ${second}` })));

    assertPlainManuscript(markup, [first, second]);
    assert.strictEqual(matchCount(markup, /distinctiveTypewriterInputMarker/g), 1);
    assert.strictEqual(registry.getNodes().size, 0);
  } finally {
    registry.dispose();
  }
});

it("static Manuscript renders bind the last two words of every multi-word paragraph without changing the copy", async () => {
  const fixtures = [
    {
      paragraph: "A distinctiveGlueMarker paragraph has plenty of words for the contract.",
      head: "A distinctiveGlueMarker paragraph has plenty of words for",
      tail: "the contract.",
    },
    {
      paragraph: "Extraordinarily internationalization.",
      head: "",
      tail: "Extraordinarily internationalization.",
    },
    {
      paragraph: "The sentence closes with a “quoted phrase.”",
      head: "The sentence closes with a",
      tail: "“quoted phrase.”",
    },
    {
      paragraph: "Zażółć gęślą jaźń podczas pięknej pogody.",
      head: "Zażółć gęślą jaźń podczas",
      tail: "pięknej pogody.",
    },
  ];
  const expectedParagraphs = Array.map(fixtures, ({ paragraph }) => paragraph);
  const expectedContents = Array.map(fixtures, ({ head, tail }) =>
    String.isEmpty(head) ? `<span class="whitespace-nowrap">${tail}</span>` : `${head} <span class="whitespace-nowrap">${tail}</span>`
  );
  const experience = { ...sampleEmployment, txt: Array.join(expectedParagraphs, " ") };
  const detailMarkup = await renderRoute(IndexRoute, { type: "experience", experience }, "en");
  const preMountMarkup = renderExperienceModal(experience);
  const detailContents = proseParagraphContents(detailMarkup);

  assert.deepStrictEqual(detailContents, expectedContents);
  assert.deepStrictEqual(proseParagraphContents(preMountMarkup), detailContents);
  for (const [name, markup] of [
    ["detail route", detailMarkup],
    ["default animated pre-mount", preMountMarkup],
  ] as const) {
    assertPlainManuscript(markup, expectedParagraphs);
    assert.strictEqual(matchCount(markup, /distinctiveGlueMarker/g), 1, name);
    for (const element of proseParagraphElements(markup)) {
      assert.notInclude(element, "\u00A0", name);
      assert.notInclude(element, "\u2060", name);
      assert.notInclude(element, "\u200B", name);
      assert.notInclude(element, "<wbr", name);
    }
  }
});

it("a single-word Manuscript Paragraph renders unchanged without a glue span", () => {
  const paragraph = "Samotne";
  const experience = { ...sampleEmployment, txt: paragraph };
  const markup = renderExperiencePage(experience);

  assertPlainManuscript(markup, [paragraph]);
  assert.deepStrictEqual(proseParagraphContents(markup), [paragraph]);
  assert.notInclude(markup, "whitespace-nowrap");
});

it("the static Experience Manuscript paragraphs use mobile-left, sm-centered presentation without a minimum-height guess", () => {
  const first = "A distinctiveParagraphPresentation sentence long enough to stand alone.";
  const second = "Another manuscript sentence long enough to stand as its own paragraph.";
  const experience = { ...sampleEmployment, txt: `${first} ${second}` };
  const markup = renderExperiencePage(experience);
  const elements = proseParagraphElements(markup);

  assert.strictEqual(Array.length(elements), 2);
  for (const paragraph of elements) {
    assert.include(paragraph, "mx-auto");
    assert.include(paragraph, "max-w-[35ch]");
    assert.include(paragraph, "text-left");
    assert.include(paragraph, "text-pretty");
    assert.include(paragraph, "sm:max-w-prose");
    assert.include(paragraph, "sm:text-center");
    assert.notInclude(paragraph, "text-wrap");
    assert.notInclude(paragraph, "text-balance");
    assert.notInclude(paragraph, "min-h-12");
    assert.notInclude(paragraph, "sm:min-h-auto");
  }
});

it("the animated Typewriter Paragraph presentation keeps plain text-wrap with the shared geometry", () => {
  const experience = { ...sampleEmployment, txt: "An animated paragraph long enough to stand alone." };
  const staticMarkup = renderExperiencePage(experience);
  const animatedMarkup = renderToStaticMarkup(createElement(AnimatedParagraph, { fullText: experience.txt, visibleText: "", status: "active" }));
  const classOf = (paragraph: string) =>
    Option.getOrThrowWith(
      pipe(
        String.match(paragraph, /class="([^"]*)"/),
        Option.map(([, className]) => className)
      ),
      () => new Error("Paragraph must declare a class attribute")
    );
  const firstElementOf = (markup: string) =>
    pipe(
      proseParagraphElements(markup),
      Array.head,
      Option.getOrElse(() => "")
    );
  const staticClasses = classOf(firstElementOf(staticMarkup));
  const animatedClasses = classOf(firstElementOf(animatedMarkup));
  const animatedTokens = String.split(animatedClasses, " ");

  for (const className of Array.filter(String.split(staticClasses, " "), (className) => className !== "text-pretty")) {
    assert.include(animatedTokens, className);
  }
  assert.include(animatedTokens, "text-wrap");
  assert.include(animatedTokens, "grid");
  assert.notInclude(animatedTokens, "text-pretty");
  assert.notInclude(animatedTokens, "text-balance");
});

it("an empty or whitespace-only Manuscript renders no paragraphs and no cursor", () => {
  const experience = { ...sampleEmployment, txt: "   \t\n " };
  const animated = renderExperienceModal(experience);
  const staticView = renderExperiencePage(experience);

  for (const markup of [animated, staticView]) {
    assert.deepStrictEqual(proseParagraphs(markup), []);
    assert.deepStrictEqual(proseParagraphElements(markup), []);
    assert.notInclude(markup, "animate-cursor-blink");
    assert.notInclude(markup, "▋");
    assert.notInclude(markup, "whitespace-nowrap");
  }
});

it("the home route markup contains no typewriter prose or machinery", async () => {
  const summary = String.repeat("A long experience summary sentence that fills the slider excerpt completely. ", 4);
  const marker = "A distinctiveModalManuscriptMarker sentence only appears inside the modal manuscript.";
  const experience = { ...sampleEmployment, txt: `${summary}${marker}` };
  const loaderData = { type: "overview", randomPageHighlights: pageHighlights, employment: [experience], portfolio: [] };
  const markup = await renderOverviewRoute(loaderData, "en");

  assertPlainManuscript(markup, []);
  assert.notInclude(markup, "distinctiveModalManuscriptMarker");
  assert.notInclude(markup, "after:content-['▋']");
  assert.notInclude(markup, "▋");
});

it("every HTML route fails closed with its own canonical and no stale content", async () => {
  const slug = "role (senior) & more";
  const homeData = { type: "overview", randomPageHighlights: pageHighlights, employment: [], portfolio: [samplePortfolio] } as const;
  const cases = [
    { route: IndexRoute, loaderData: homeData, params: {}, canonical: HOME_URL },
    { route: IndexRoute, loaderData: homeData, params: { slug }, canonical: experiencePageAddress(slug).canonical },
    {
      route: IndexRoute,
      loaderData: homeData,
      params: { slug: "bad-\uD800-slug" },
      canonical: experiencePageAddress("bad-\uD800-slug").canonical,
    },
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

    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW, canonical);
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: canonical }], canonical);
    assert.isFalse(Array.some(head.meta, isStructuredDataTag), canonical);
    assert.notInclude(JSON.stringify(head), samplePortfolio.role, canonical);
  }
});

it("successful Experience matches fail closed without a crawlable, matching loaded identity", async () => {
  const requestedSlug = "api/rpc/data";
  const params = { slug: requestedSlug } as const;
  const canonical = experiencePageAddress(requestedSlug).canonical;
  const cases = [
    { name: "disallowed Experience", loaderData: { type: "experience", experience: { ...samplePortfolio, slug: requestedSlug } } },
    { name: "stale Experience", loaderData: { type: "experience", experience: samplePortfolio } },
    { name: "missing loader data", loaderData: null },
    { name: "malformed Experience", loaderData: { type: "experience" } },
    { name: "wrong Page type", loaderData: { type: "overview", randomPageHighlights: pageHighlights, employment: [], portfolio: [] } },
  ] as const;

  for (const { name, loaderData } of cases) {
    const input = { loaderData, params };
    const head = await headOf(IndexRoute, input);
    const headers = await headersOf(input);

    assert.strictEqual(canonicalHref(head), canonical, name);
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW, name);
    assert.strictEqual(headers?.["X-Robots-Tag"], NOINDEX_FOLLOW, name);
    assert.isFalse(Array.some(head.meta, isStructuredDataTag), name);
    assert.notInclude(JSON.stringify(head), samplePortfolio.role, name);
  }
});

it("successful routes fail closed when loader data cannot produce their Page head", async () => {
  const cases = [
    { name: "malformed optional-slug page", route: IndexRoute, loaderData: { type: "experience" }, canonical: HOME_URL },
    { name: "unrecognized Static page", route: ContactRoute, loaderData: { type: "unknown" }, canonical: absoluteUrl("/contact") },
  ] as const;

  for (const { name, route, loaderData, canonical } of cases) {
    const input = { loaderData, params: {} };
    const head = await headOf(route, input);
    const headers = await headersOf(input);

    assert.strictEqual(canonicalHref(head), canonical, name);
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW, name);
    assert.strictEqual(headers?.["X-Robots-Tag"], NOINDEX_FOLLOW, name);
    assert.isFalse(Array.some(head.meta, isStructuredDataTag), name);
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
  const headers = await headersOf({ loaderData: { type: "contact" } });

  assert.strictEqual(headers["Content-Language"], "pl");
  assert.strictEqual(headers["Cache-Control"], "private, no-cache");
  assert.strictEqual(headers.Vary, "Cookie, Accept-Language");
  assert.strictEqual(headers["X-Content-Type-Options"], "nosniff");
  assert.strictEqual(headers["Content-Signal"], CONTENT_SIGNAL);
  assert.strictEqual(headers["X-Robots-Tag"], INDEXABLE_ROBOTS);
  assert.include(headers.Link, "https://www.remiforge.dev/llms.txt");
});
