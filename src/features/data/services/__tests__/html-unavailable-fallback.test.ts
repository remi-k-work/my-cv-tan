import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { RequiredDataError } from "@/domain/errors";
import { HtmlUnavailableFallback } from "../html-unavailable-fallback";

it.effect("required HTML data failures preserve the rendered error page and return a non-cacheable 503", () =>
  Effect.gen(function* () {
    const unavailable = yield* HtmlUnavailableFallback;
    const request = new Request("https://www.remiforge.dev/education");
    const errorResponse = new Response("<!doctype html><title>Error</title>", {
      status: 500,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });

    yield* unavailable.mark(request, new RequiredDataError({ dataset: "education list", message: "missing" }));
    const response = yield* unavailable.apply(request, errorResponse);

    assert.strictEqual(response.status, 503);
    assert.strictEqual(response.headers.get("Content-Type"), "text/html; charset=utf-8");
    assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
    assert.strictEqual(response.headers.get("X-Robots-Tag"), "noindex, follow");
    assert.strictEqual(response.headers.get("Retry-After"), "300");
    assert.strictEqual(yield* Effect.promise(() => response.text()), "<!doctype html><title>Error</title>");
  }).pipe(Effect.provide(HtmlUnavailableFallback.layer))
);

it.effect("ordinary HTML 404 responses keep their status and headers", () =>
  Effect.gen(function* () {
    const unavailable = yield* HtmlUnavailableFallback;
    const request = new Request("https://www.remiforge.dev/missing");
    const notFound = new Response("Not found", { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });

    yield* unavailable.mark(request, new Error("missing slug"));
    const returned = yield* unavailable.apply(request, notFound);
    assert.strictEqual(returned, notFound);
    assert.isNull(returned.headers.get("Retry-After"));
  }).pipe(Effect.provide(HtmlUnavailableFallback.layer))
);
