import { assert, it } from "@effect/vitest";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { SITEMAP_URL } from "@/domain/links";
import { unavailableMachineDocument, unavailableMachineDocumentResponder } from "../machine-document";

it("the unavailable Machine document outcome and responder are constructed from a Surface body and identity", async () => {
  const input = { body: "<urlset/>", identity: { kind: "sitemap", contentLocation: SITEMAP_URL } } as const;
  const document = unavailableMachineDocument(input);
  const response = unavailableMachineDocumentResponder(input)(new Request(SITEMAP_URL));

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
  assert.strictEqual(await response.text(), "<urlset/>");
});
