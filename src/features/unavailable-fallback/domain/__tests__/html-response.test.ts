import { assert, it } from "@effect/vitest";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";
import { UNAVAILABLE_HEADERS, unavailableHtmlResponse } from "../html-response";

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
  assert.include(response.headers.get("Link") ?? "", "llms.txt");
  assert.strictEqual(response.headers.get("Content-Signal"), CONTENT_SIGNAL);
  assert.strictEqual(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.strictEqual(response.headers.get("Cache-Control"), UNAVAILABLE_HEADERS["Cache-Control"]);
  assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(response.headers.get("X-Robots-Tag"), UNAVAILABLE_HEADERS["X-Robots-Tag"]);
  assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
  assert.strictEqual(response.headers.get("Retry-After"), UNAVAILABLE_HEADERS["Retry-After"]);
  assert.strictEqual(response.headers.get("Retry-After"), "300");
  assert.strictEqual(await response.text(), "<!doctype html><title>Error</title>");
});

it("non-HTML responses pass through the unavailable HTML envelope untouched", async () => {
  const json = new Response('{"error":true}', { status: 500, headers: { "Content-Type": "application/json" } });
  const plain = new Response("failure", { status: 500, headers: { "Content-Type": "text/plain" } });
  const untyped = new Response("failure", { status: 500 });

  for (const response of [json, plain, untyped]) {
    assert.strictEqual(unavailableHtmlResponse(response), response);
    assert.strictEqual(response.status, 500);
    assert.isNull(response.headers.get("Retry-After"));
  }
  assert.strictEqual(await json.text(), '{"error":true}');
});
