import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlUnavailableFallback } from "../html-unavailable-fallback";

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
