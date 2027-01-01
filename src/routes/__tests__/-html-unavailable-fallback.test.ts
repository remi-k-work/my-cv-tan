import { createMemoryHistory, createRootRoute, createRoute, createRouter, HeadContent, RouterContextProvider } from "@tanstack/react-router";
import { assert, it } from "@effect/vitest";
import { Array, Layer, ManagedRuntime, String } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Route as RootRoute } from "@/routes/__root";
import { Route as EducationRoute } from "@/routes/education";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";
import { loadEducation } from "@/loaders/pages";
import { runServerPageLoader } from "@/loaders/pages.server";
import { EDUCATION_PATH } from "@/domain/page-paths";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { BRANDED_TITLE } from "@/domain/site";
import { UNAVAILABLE_COPY } from "@/features/unavailable-fallback/domain/page-head";
import { absoluteUrl } from "@/domain/urls";
import { unavailableData } from "@/testing/data";
import { initializeTranslations, testTranslate } from "@/testing/translations";

// Counts every match of a global pattern; an absent match counts as zero
const matchCount = (markup: string, pattern: RegExp) => Array.length(Array.fromIterable(String.matchAll(markup, pattern)));

await initializeTranslations();

it("a required-data failure produces the complete unavailable HTML fallback", async () => {
  const runtime = ManagedRuntime.make(Layer.mergeAll(HtmlUnavailableFallback.layer, Layer.succeed(Data, unavailableData)));
  const request = new Request(absoluteUrl(EDUCATION_PATH));

  try {
    const root = createRootRoute({
      loader: () => ({ language: "pl" as const }),
      head: (context) => RootRoute.options.head!(context as never),
      headers: (context) => RootRoute.options.headers!(context as never),
    });
    const education = createRoute({
      getParentRoute: () => root,
      path: EDUCATION_PATH,
      loader: () => runtime.runPromise(runServerPageLoader(request, "pl", loadEducation)),
      head: (context) => EducationRoute.options.head!(context as never),
    });
    const router = createRouter({
      routeTree: root.addChildren([education]),
      history: createMemoryHistory({ initialEntries: [EDUCATION_PATH] }),
    });

    await router.load();
    const markup = renderToStaticMarkup(createElement(RouterContextProvider, { router } as never, createElement(HeadContent)));

    const errorResponse = new Response("<!doctype html><title>Error</title>", {
      headers: { "Content-Type": "text/html; charset=utf-8", ...router.state.matches[0]?.headers },
      status: 500,
    });
    const response = await runtime.runPromise(HtmlUnavailableFallback.use((unavailable) => unavailable.apply(request, errorResponse)));
    const translate = testTranslate("pl");

    assert.strictEqual(response.status, 503);
    assert.strictEqual(response.statusText, "Service Unavailable");
    assert.strictEqual(response.headers.get("Content-Type"), "text/html; charset=utf-8");
    assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
    assert.strictEqual(response.headers.get("Retry-After"), "300");
    assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
    assert.strictEqual(response.headers.get("Content-Signal"), CONTENT_SIGNAL);
    assert.strictEqual(response.headers.get("Content-Language"), "pl");
    assert.strictEqual(response.headers.get("Vary"), "Cookie, Accept-Language");
    assert.include(response.headers.get("Link") ?? "", "llms.txt");
    assert.strictEqual(await response.text(), "<!doctype html><title>Error</title>");

    assert.strictEqual(matchCount(markup, /<title>/g), 1);
    assert.include(markup, `<title>${BRANDED_TITLE(translate(UNAVAILABLE_COPY.title))}</title>`);
    assert.include(markup, `<meta name="description" content="${translate(UNAVAILABLE_COPY.description)}"`);
    assert.strictEqual(matchCount(markup, /<meta name="robots"/g), 1);
    assert.include(markup, `<meta name="robots" content="${NOINDEX_FOLLOW}"`);
    assert.strictEqual(matchCount(markup, /<link rel="canonical"/g), 1);
    assert.include(markup, `<link rel="canonical" href="${absoluteUrl(EDUCATION_PATH)}"`);
    assert.notInclude(markup, "application/ld+json");
  } finally {
    await runtime.dispose();
  }
});
