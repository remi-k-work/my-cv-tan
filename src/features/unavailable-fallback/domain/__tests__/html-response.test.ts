import { assert, it } from "@effect/vitest";
import { Array, Option } from "effect";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";
import { unavailableHtmlResponse } from "../html-response";

it("the unavailable HTML envelope keeps the response body and existing headers while applying the 503 headers", async () => {
  const original = new Response("<!doctype html><title>Error</title>", {
    status: 500,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-cache",
      "Content-Language": "pl",
      Vary: "Cookie, Accept-Language",
      Link: '<https://www.remiforge.dev/llms.txt>; rel="describedby"',
      "Content-Signal": CONTENT_SIGNAL,
      "X-Content-Type-Options": "nosniff",
    },
  });

  const response = unavailableHtmlResponse(original);

  assert.notStrictEqual(response, original);
  assert.strictEqual(original.status, 500);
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
  assert.strictEqual(await response.text(), "<!doctype html><title>Error</title>");
});

it("non-HTML responses pass through the unavailable HTML envelope untouched", async () => {
  const json = new Response('{"error":true}', { status: 500, headers: { "Content-Type": "application/json" } });
  const plain = new Response("failure", { status: 500, headers: { "Content-Type": "text/plain" } });
  const untyped = new Response("failure", { status: 500 });

  Array.forEach([json, plain, untyped], (response) => {
    assert.strictEqual(unavailableHtmlResponse(response), response);
    assert.strictEqual(response.status, 500);
    assert.isNull(response.headers.get("Retry-After"));
  });
  assert.strictEqual(await json.text(), '{"error":true}');
});
