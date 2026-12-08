import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { RequiredDataError } from "@/domain/errors";
import { HtmlUnavailableFallback } from "../html-unavailable-fallback";

it.effect("ordinary HTML 404 responses keep their status and headers", () =>
  Effect.gen(function* () {
    const unavailable = yield* HtmlUnavailableFallback;
    const request = new Request("https://www.remiforge.dev/missing");
    const notFound = new Response("Not found", { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
    const error = new Error("missing slug");

    const returnedError = yield* unavailable.track(request)(Effect.fail(error)).pipe(Effect.flip);
    const returned = yield* unavailable.apply(request, notFound);
    assert.strictEqual(returnedError, error);
    assert.strictEqual(returned, notFound);
    assert.isNull(returned.headers.get("Retry-After"));
  }).pipe(Effect.provide(HtmlUnavailableFallback.layer))
);

it.effect("required-data tracking is isolated by request and consumed once", () =>
  Effect.gen(function* () {
    const unavailable = yield* HtmlUnavailableFallback;
    const failedRequest = new Request("https://www.remiforge.dev/education");
    const healthyRequest = new Request("https://www.remiforge.dev/contact");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });
    const unrelated = new Error("unrelated");

    yield* unavailable.track(failedRequest)(Effect.fail(failure)).pipe(Effect.flip);
    yield* unavailable.track(healthyRequest)(Effect.fail(unrelated)).pipe(Effect.flip);

    const healthyResponse = new Response("Contact", { headers: { "Content-Type": "text/html" } });
    const unavailableResponse = yield* unavailable.apply(failedRequest, new Response("Education", { headers: { "Content-Type": "text/html" } }));
    const passedThrough = yield* unavailable.apply(healthyRequest, healthyResponse);
    const replayResponse = new Response("Retry", { headers: { "Content-Type": "text/html" } });
    const afterConsumption = yield* unavailable.apply(failedRequest, replayResponse);

    assert.strictEqual(unavailableResponse.status, 503);
    assert.strictEqual(unavailableResponse.headers.get("Retry-After"), "300");
    assert.strictEqual(passedThrough, healthyResponse);
    assert.strictEqual(afterConsumption, replayResponse);
  }).pipe(Effect.provide(HtmlUnavailableFallback.layer))
);
