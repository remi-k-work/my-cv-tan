import { assert, it } from "@effect/vitest";
import { Array, Effect, Layer, Logger, Option } from "effect";
import { RequiredDataError } from "@/domain/errors";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { SITEMAP_URL } from "@/domain/links";
import { UnavailableFallback } from "../unavailable-fallback";

const markUnavailable = (fallback: UnavailableFallback["Service"], request: Request, failure: RequiredDataError) =>
  fallback.trackPageLoader(request, Effect.fail(failure)).pipe(Effect.flip);

it.effect("only RequiredDataError marks a request as unavailable", () =>
  Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const failedRequest = new Request("https://www.remiforge.dev/education");
    const unrelatedRequest = new Request("https://www.remiforge.dev/contact");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });
    const unrelated = new Error("unrelated");

    const returnedFailure = yield* markUnavailable(fallback, failedRequest, failure);
    const returnedUnrelated = yield* fallback.trackPageLoader(unrelatedRequest, Effect.fail(unrelated)).pipe(Effect.flip);

    const unavailableResponse = yield* fallback.finalizeResponse(failedRequest, new Response("Education", { headers: { "Content-Type": "text/html" } }));
    const healthyResponse = new Response("Contact", { headers: { "Content-Type": "text/html" } });
    const passedThrough = yield* fallback.finalizeResponse(unrelatedRequest, healthyResponse);

    assert.strictEqual(returnedFailure, failure);
    assert.strictEqual(returnedUnrelated, unrelated);
    assert.strictEqual(unavailableResponse.status, 503);
    assert.strictEqual(passedThrough, healthyResponse);
  }).pipe(Effect.provide(UnavailableFallback.layer))
);

it.effect("required-data tracking is isolated by request and consumed once", () =>
  Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const failedRequest = new Request("https://www.remiforge.dev/education");
    const healthyRequest = new Request("https://www.remiforge.dev/contact");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });
    const unrelated = new Error("unrelated");

    yield* markUnavailable(fallback, failedRequest, failure);
    yield* fallback.trackPageLoader(healthyRequest, Effect.fail(unrelated)).pipe(Effect.flip);

    const healthyResponse = new Response("Contact", { headers: { "Content-Type": "text/html" } });
    const unavailableResponse = yield* fallback.finalizeResponse(failedRequest, new Response("Education", { headers: { "Content-Type": "text/html" } }));
    const passedThrough = yield* fallback.finalizeResponse(healthyRequest, healthyResponse);
    const replayResponse = new Response("Retry", { headers: { "Content-Type": "text/html" } });
    const afterConsumption = yield* fallback.finalizeResponse(failedRequest, replayResponse);

    assert.strictEqual(unavailableResponse.status, 503);
    assert.strictEqual(unavailableResponse.headers.get("Retry-After"), "300");
    assert.strictEqual(passedThrough, healthyResponse);
    assert.strictEqual(afterConsumption, replayResponse);
  }).pipe(Effect.provide(UnavailableFallback.layer))
);

it.effect("the response finalizer preserves the HTML body and headers while applying the exact 503 envelope", () =>
  Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const request = new Request("https://www.remiforge.dev/education");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });
    yield* markUnavailable(fallback, request, failure);

    const original = new Response("<!doctype html><title>Error</title>", {
      status: 500,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Language": "pl",
        Vary: "Cookie, Accept-Language",
        Link: '<https://www.remiforge.dev/llms.txt>; rel="describedby"',
        "Content-Signal": CONTENT_SIGNAL,
        "X-Content-Type-Options": "nosniff",
      },
    });
    const response = yield* fallback.finalizeResponse(request, original);

    assert.notStrictEqual(response, original);
    assert.strictEqual(response.status, 503);
    assert.strictEqual(response.statusText, "Service Unavailable");
    assert.strictEqual(response.headers.get("Content-Type"), "text/html; charset=utf-8");
    assert.strictEqual(response.headers.get("Content-Language"), "pl");
    assert.strictEqual(response.headers.get("Vary"), "Cookie, Accept-Language");
    assert.strictEqual(response.headers.get("Content-Signal"), CONTENT_SIGNAL);
    assert.strictEqual(response.headers.get("X-Content-Type-Options"), "nosniff");
    assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
    assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
    assert.strictEqual(response.headers.get("Retry-After"), "300");
    assert.include(
      Option.getOrElse(Option.fromNullishOr(response.headers.get("Link")), () => ""),
      "llms.txt"
    );
    assert.strictEqual(yield* Effect.promise(() => response.text()), "<!doctype html><title>Error</title>");
  }).pipe(Effect.provide(UnavailableFallback.layer))
);

it.effect("only HTML responses receive the unavailable envelope", () =>
  Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const request = new Request("https://www.remiforge.dev/education");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });
    yield* markUnavailable(fallback, request, failure);

    const json = new Response('{"error":true}', { status: 500, headers: { "Content-Type": "application/json" } });
    const returned = yield* fallback.finalizeResponse(request, json);

    assert.strictEqual(returned, json);
    assert.strictEqual(json.status, 500);
    assert.isNull(json.headers.get("Retry-After"));
  }).pipe(Effect.provide(UnavailableFallback.layer))
);

it.effect("router middleware results keep their shape and only HTML responses are rewrapped", () =>
  Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const htmlRequest = new Request("https://www.remiforge.dev/education");
    const jsonRequest = new Request("https://www.remiforge.dev/api");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });
    yield* markUnavailable(fallback, htmlRequest, failure);
    yield* markUnavailable(fallback, jsonRequest, failure);

    const html = new Response("<!doctype html><title>Error</title>", { headers: { "Content-Type": "text/html" } });
    const result = { context: { route: "education" }, pathname: "/education", response: html };
    const finalized = yield* fallback.finalizeRouterResult(htmlRequest, result);
    const json = new Response('{"error":true}', { headers: { "Content-Type": "application/json" } });
    const jsonResult = { context: {}, pathname: "/api", response: json };
    const jsonFinalized = yield* fallback.finalizeRouterResult(jsonRequest, jsonResult);
    const direct = yield* fallback.finalizeRouterResult(htmlRequest, new Response("Unmarked", { headers: { "Content-Type": "text/html" } }));

    assert.notStrictEqual(finalized, result);
    assert.strictEqual(finalized.context, result.context);
    assert.strictEqual(finalized.pathname, "/education");
    assert.strictEqual(finalized.response.status, 503);
    assert.strictEqual(jsonFinalized, jsonResult);
    assert.strictEqual(direct.status, 200);
  }).pipe(Effect.provide(UnavailableFallback.layer))
);

it.effect("an unavailable Machine document outcome and responder are constructed from a Surface body and identity", () =>
  Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const identity = { kind: "sitemap", contentLocation: SITEMAP_URL } as const;
    const input = { body: "<urlset/>", identity };
    const document = yield* fallback.unavailableMachineDocument(input);
    const responder = yield* fallback.unavailableMachineDocumentResponder(input);
    const response = responder(new Request(SITEMAP_URL));

    assert.deepStrictEqual(document, {
      kind: "sitemap",
      outcome: "unavailable",
      body: "<urlset/>",
      contentLocation: SITEMAP_URL,
    });
    assert.strictEqual(response.status, 503);
    assert.strictEqual(response.headers.get("Content-Type"), "application/xml; charset=utf-8");
    assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
    assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
    assert.strictEqual(response.headers.get("Retry-After"), "300");
    assert.strictEqual(response.headers.get("Content-Location"), SITEMAP_URL);
    assert.strictEqual(yield* Effect.promise(() => response.text()), "<urlset/>");
  }).pipe(Effect.provide(UnavailableFallback.layer))
);

it.effect("machine-document recovery runs only for RequiredDataError", () =>
  Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const existing = () => new Response("existing");
    let recoveries = 0;
    const recovered = () => new Response("recovered");
    const succeeded = yield* fallback.recoverMachineDocument(Effect.succeed(existing), () => {
      recoveries++;
      return Effect.succeed(recovered);
    });
    const failed = yield* fallback.recoverMachineDocument(Effect.fail(new RequiredDataError({ dataset: "sitemap", message: "Unavailable" })), () => {
      recoveries++;
      return Effect.succeed(recovered);
    });

    assert.strictEqual(succeeded, existing);
    assert.strictEqual(failed, recovered);
    assert.strictEqual(recoveries, 1);
  }).pipe(Effect.provide(UnavailableFallback.layer))
);

it.effect("page loader failures are logged before the original error returns", () => {
  const logs: Array<{ readonly level: unknown; readonly message: ReadonlyArray<unknown> }> = [];
  const collector = Logger.make<unknown, void>(({ logLevel, message: logged }) => {
    logs.push({ level: logLevel, message: Array.fromIterable(logged as Iterable<unknown>) });
  });

  return Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const request = new Request("https://www.remiforge.dev/education");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });

    const returned = yield* markUnavailable(fallback, request, failure);

    const log = Option.getOrThrow(Array.head(logs));
    assert.strictEqual(returned, failure);
    assert.strictEqual(Array.length(logs), 1);
    assert.strictEqual(log.level, "Error");
    assert.isTrue(Array.some(log.message, (message) => message === failure));
  }).pipe(Effect.provide(Layer.mergeAll(Logger.layer([collector]), UnavailableFallback.layer)));
});

it.effect("a request is still marked and the original error returns when logging fails", () => {
  const broken = Logger.make<unknown, void>(() => {
    throw new Error("logger failed");
  });

  return Effect.gen(function* () {
    const fallback = yield* UnavailableFallback;
    const request = new Request("https://www.remiforge.dev/education");
    const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });

    const returned = yield* markUnavailable(fallback, request, failure);
    const response = yield* fallback.finalizeResponse(
      request,
      new Response("<!doctype html><title>Error</title>", { headers: { "Content-Type": "text/html" } })
    );

    assert.strictEqual(returned, failure);
    assert.strictEqual(response.status, 503);
  }).pipe(Effect.provide(Layer.mergeAll(Logger.layer([broken]), UnavailableFallback.layer)));
});
