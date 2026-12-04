import { assert, it } from "@effect/vitest";
import { Route as LlmsTxtRoute } from "@/routes/llms[.]txt";
import { machineDocumentRouteHandler } from "@/testing/machine-document-route";
import { experiencePath } from "@/domain/urls";
import { CONTENT_SIGNAL } from "@/domain/constants";
import { AI_INDEX } from "@/domain/links";
import experienceEn from "@/assets/data/en/experience.json";
import experiencePl from "@/assets/data/pl/experience.json";

const llmsTxtHandler = machineDocumentRouteHandler(LlmsTxtRoute);
const slugs = new Set([...experienceEn, ...experiencePl].map(({ slug }) => slug));

it("llms.txt serves the real portfolio assets as the AI index with the discovery header set", async () => {
  const response = await llmsTxtHandler({ request: new Request(AI_INDEX.url) });

  assert.strictEqual(response.status, 200);
  assert.strictEqual(response.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.strictEqual(response.headers.get("Content-Language"), "en");
  assert.strictEqual(response.headers.get("Content-Signal"), CONTENT_SIGNAL);
  assert.strictEqual(response.headers.get("Content-Location"), AI_INDEX.url);
  // llms.txt is the only AI index, so it advertises no sibling and never links itself
  assert.isNull(response.headers.get("Link"));
  assert.strictEqual(response.headers.get("X-Robots-Tag"), "noindex, follow");

  const txt = await response.text();
  assert.include(txt, "# Remi Forge");
  for (const slug of slugs) assert.include(txt, `](https://www.remiforge.dev${experiencePath(slug)})`);
  for (const twin of ["index.md", "education.md", "contact.md"]) assert.include(txt, twin);
});

it("the AI index answers every request with the same English document", async () => {
  // The discovery index is a unilingual English document and ignores both query overrides and headers.
  const english = await llmsTxtHandler({ request: new Request(AI_INDEX.url) });
  const negotiated = await llmsTxtHandler({ request: new Request(AI_INDEX.url, { headers: { "Accept-Language": "pl" } }) });
  const pinned = await llmsTxtHandler({ request: new Request(`${AI_INDEX.url}?lang=pl`) });

  for (const response of [negotiated, pinned]) {
    assert.strictEqual(response.headers.get("Content-Language"), "en");
    assert.isNull(response.headers.get("Vary"));
  }
  const englishBody = await english.text();
  assert.strictEqual(await negotiated.text(), englishBody);
  assert.strictEqual(await pinned.text(), englishBody);
});
