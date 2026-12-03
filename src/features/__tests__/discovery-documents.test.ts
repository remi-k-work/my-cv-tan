// The discovery documents over the real runtime and the real routes: llms.txt serves the
// portfolio as the English AI index, and answers every request with the same document. The
// machine-document HEAD contract is pinned once here, over both families' routes, because the
// shared route factory binds GET and HEAD to one handler.

import { assert, it } from "@effect/vitest";
import { Route as ContactMdRoute } from "@/routes/contact[.]md";
import { Route as EducationMdRoute } from "@/routes/education[.]md";
import { Route as ExperienceMdRoute } from "@/routes/{$slug}[.]md";
import { Route as HomeMdRoute } from "@/routes/index[.]md";
import { Route as LlmsTxtRoute } from "@/routes/llms[.]txt";
import { Route as RobotsRoute } from "@/routes/robots[.]txt";
import { Route as SitemapRoute } from "@/routes/sitemap[.]xml";
import { routeHandler, routeHandlers } from "@/testing/route-handlers";
import { absoluteUrl, experiencePath, experienceTwinPath } from "@/domain/urls";
import { CONTENT_SIGNAL } from "@/domain/constants";
import { LLMS_TXT_INDEX } from "@/domain/links";
import experienceEn from "@/assets/data/en/experience.json";
import experiencePl from "@/assets/data/pl/experience.json";

const llmsTxtHandler = routeHandler(LlmsTxtRoute);

const slugs = new Set([...experienceEn, ...experiencePl].map(({ slug }) => slug));

it("llms.txt serves the real portfolio assets as the AI index with the discovery header set", async () => {
  const response = await llmsTxtHandler({ request: new Request(LLMS_TXT_INDEX.url) });

  assert.strictEqual(response.status, 200);
  assert.strictEqual(response.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.strictEqual(response.headers.get("Content-Language"), "en");
  assert.strictEqual(response.headers.get("Content-Signal"), CONTENT_SIGNAL);
  assert.strictEqual(response.headers.get("Content-Location"), LLMS_TXT_INDEX.url);
  // llms.txt is the only AI index, so it advertises no sibling and never links itself
  assert.isNull(response.headers.get("Link"));
  assert.strictEqual(response.headers.get("X-Robots-Tag"), "noindex, follow");

  const txt = await response.text();
  assert.include(txt, "# Remi Forge");
  for (const slug of slugs) assert.include(txt, `](https://www.remiforge.dev${experiencePath(slug)})`);
  for (const twin of ["index.md", "education.md", "contact.md"]) assert.include(txt, twin);
});

it("the GEO index documents answer every request with the same English document", async () => {
  // The discovery index is a unilingual English document and ignores both query overrides and headers.
  const english = await llmsTxtHandler({ request: new Request(LLMS_TXT_INDEX.url) });
  const negotiated = await llmsTxtHandler({ request: new Request(LLMS_TXT_INDEX.url, { headers: { "Accept-Language": "pl" } }) });
  const pinned = await llmsTxtHandler({ request: new Request(`${LLMS_TXT_INDEX.url}?lang=pl`) });

  for (const response of [negotiated, pinned]) {
    assert.strictEqual(response.headers.get("Content-Language"), "en");
    assert.isNull(response.headers.get("Vary"));
  }
  const englishBody = await english.text();
  assert.strictEqual(await negotiated.text(), englishBody);
  assert.strictEqual(await pinned.text(), englishBody);
});

it("every machine document answers HEAD with GET metadata and no body", async () => {
  const firstSlug = experienceEn[0]!.slug;
  const documents = [
    [LlmsTxtRoute, LLMS_TXT_INDEX.url],
    [RobotsRoute, absoluteUrl("/robots.txt")],
    [SitemapRoute, absoluteUrl("/sitemap.xml")],
    [HomeMdRoute, absoluteUrl("/index.md")],
    [EducationMdRoute, absoluteUrl("/education.md")],
    [ContactMdRoute, absoluteUrl("/contact.md")],
    [ExperienceMdRoute, absoluteUrl(experienceTwinPath(firstSlug))],
  ] as const;

  for (const [route, url] of documents) {
    const { get, head } = routeHandlers(route);

    const getResponse = await get({ request: new Request(url) });
    const headResponse = await head({ request: new Request(url, { method: "HEAD" }) });

    assert.strictEqual(headResponse.status, getResponse.status, url);
    assert.deepStrictEqual(Object.fromEntries(headResponse.headers), Object.fromEntries(getResponse.headers), url);
    assert.strictEqual(await headResponse.text(), "", url);
  }
});
