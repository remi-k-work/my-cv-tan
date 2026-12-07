// tanstack
import { createMemoryHistory, createRootRoute, createRoute, createRouter, HeadContent, RouterContextProvider } from "@tanstack/react-router";
import { createServerEntry } from "@tanstack/react-start/server";

// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vite-plus/test";
import { Route as RootRoute } from "@/routes/__root";
import { Route as EducationRoute } from "@/routes/education";
import { htmlDataResponseMiddleware } from "@/start";
import { EDUCATION_PATH, NOINDEX_FOLLOW } from "@/domain/constants";
import { BRANDED_TITLE, UNAVAILABLE_COPY } from "@/domain/site";
import { absoluteUrl } from "@/domain/urls";
import { initializeTranslations, testTranslate } from "@/testing/translations";

// Fail at the Data boundary; the real loader, marker, heads, and middleware stay in the path under test
vi.mock("@/features/data/services/data", async (importOriginal) => {
  const { Data } = await importOriginal<typeof import("@/features/data/services/data")>();
  const { Layer } = await import("effect");
  const { unavailableData } = await import("@/testing/data");

  return { Data: Object.assign(Data, { layer: Layer.succeed(Data, unavailableData) }) };
});

// This fallback suite does not establish a GT request scope; the adapter has its own focused test
vi.mock("@/lib/request-language", () => ({ requestLanguage: () => "pl" }));

await initializeTranslations();

it("a required-data failure produces the complete unavailable HTML fallback", async () => {
  const request = new Request(absoluteUrl(EDUCATION_PATH));
  let markup = "";

  const entry = createServerEntry({
    fetch: async (incoming) => {
      const root = createRootRoute({
        loader: () => ({ language: "pl" as const }),
        head: (context) => RootRoute.options.head!(context as never),
        headers: (context) => RootRoute.options.headers!(context as never),
      });
      const loader = EducationRoute.options.loader as unknown as (context: never) => unknown;
      const education = createRoute({
        getParentRoute: () => root,
        path: EDUCATION_PATH,
        loader: (context) => loader(context as never),
        head: (context) => EducationRoute.options.head!(context as never),
      });
      const router = createRouter({
        routeTree: root.addChildren([education]),
        history: createMemoryHistory({ initialEntries: [EDUCATION_PATH] }),
      });

      // The real loader raises RequiredDataError, marks this request, and leaves an error match whose real heads are projected
      await router.load();
      markup = renderToStaticMarkup(createElement(RouterContextProvider, { router } as never, createElement(HeadContent)));

      const errorResponse = new Response("<!doctype html><title>Error</title>", {
        headers: { "Content-Type": "text/html; charset=utf-8", ...router.state.matches[0]?.headers },
        status: 500,
      });
      const result = await htmlDataResponseMiddleware.options.server!({
        handlerType: "router",
        request: incoming,
        next: async () => ({ context: {}, pathname: EDUCATION_PATH, request: incoming, response: errorResponse }),
      } as never);

      return (result as { response: Response }).response;
    },
  });

  const response = await entry.fetch(request);
  const translate = testTranslate("pl");

  assert.strictEqual(response.status, 503);
  assert.strictEqual(response.statusText, "Service Unavailable");
  assert.strictEqual(response.headers.get("Content-Type"), "text/html; charset=utf-8");
  assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(response.headers.get("Retry-After"), "300");
  assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
  assert.strictEqual(response.headers.get("Content-Language"), "pl");
  assert.strictEqual(response.headers.get("Vary"), "Cookie, Accept-Language");
  assert.include(response.headers.get("Link") ?? "", "llms.txt");
  assert.strictEqual(await response.text(), "<!doctype html><title>Error</title>");

  assert.strictEqual((markup.match(/<title>/g) ?? []).length, 1);
  assert.include(markup, `<title>${BRANDED_TITLE(translate(UNAVAILABLE_COPY.title))}</title>`);
  assert.include(markup, `<meta name="description" content="${translate(UNAVAILABLE_COPY.description)}"`);
  assert.strictEqual((markup.match(/<meta name="robots"/g) ?? []).length, 1);
  assert.include(markup, `<meta name="robots" content="${NOINDEX_FOLLOW}"`);
  assert.strictEqual((markup.match(/<link rel="canonical"/g) ?? []).length, 1);
  assert.include(markup, `<link rel="canonical" href="${absoluteUrl(EDUCATION_PATH)}"`);
  assert.notInclude(markup, "application/ld+json");
});
