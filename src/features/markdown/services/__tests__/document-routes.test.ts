import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS } from "@/domain/http";
import { absoluteUrl, experienceMarkdownPath, experiencePath } from "@/domain/urls";
import { CACHEABLE_HEADERS } from "@/lib/http-response";
import { Route as ContactMdRoute } from "@/routes/contact[.]md";
import { Route as EducationMdRoute } from "@/routes/education[.]md";
import { Route as ExperienceMdRoute } from "@/routes/{$slug}[.]md";
import { Route as HomeMdRoute } from "@/routes/index[.]md";
import { routeHandler } from "@/testing/route-handlers";
import { contactHead, educationHead, homeHead } from "@/features/document-head/domain/page-head";
import { translationFor } from "@/lib/gt-translations";

import experienceEn from "@/assets/data/en/experience.json";

// types
import type { PreferredLanguage } from "@/domain/models";

// The routes are the public surface; read the handler each one actually binds
const homeHandler = routeHandler(HomeMdRoute);
const educationHandler = routeHandler(EducationMdRoute);
const contactHandler = routeHandler(ContactMdRoute);
const experienceHandler = routeHandler(ExperienceMdRoute);

const firstSlug = experienceEn[0]!.slug;

it("a served twin renders the English source document whatever the request asks for", async () => {
  const home = await (await homeHandler({ request: new Request("https://www.remiforge.dev/index.md?lang=pl") })).text();

  assert.include(home, "## Experience");
  assert.include(home, "## Portfolio Projects");
  assert.include(home, "## Related documents");
  assert.notInclude(home, "## Doświadczenie");
});

// Extracts the canonical URI reference from RFC 8288 Link header.
const headerCanonical = (header: string | null) =>
  header
    ?.split(", ")
    .find((entry) => entry.includes(`rel="canonical"`))
    ?.match(/^<([^>]+)>/)?.[1];

it("a served twin's response canonical names the very page its frontmatter cites", async () => {
  for (const [handler, path] of [
    [homeHandler, "/index.md"],
    [educationHandler, "/education.md"],
    [contactHandler, "/contact.md"],
  ] as const) {
    const response = await handler({ request: new Request(absoluteUrl(path)) });
    const canonical = headerCanonical(response.headers.get("Link"));

    assert.isDefined(canonical, `${path} advertised no canonical in its Link header`);
    assert.include(await response.text(), `canonical: ${JSON.stringify(canonical)}`);
  }

  const detail = await experienceHandler({ request: new Request(absoluteUrl(experienceMarkdownPath(firstSlug))) });
  const detailCanonical = headerCanonical(detail.headers.get("Link"));

  assert.strictEqual(detailCanonical, absoluteUrl(experiencePath(firstSlug)));
  assert.include(await detail.text(), `canonical: ${JSON.stringify(detailCanonical)}`);
});

it("HTML heads advertise the single English Markdown twin and responses do not claim it is a localized HTML page", async () => {
  const pages = [
    [homeHandler, (preferredLanguage: PreferredLanguage) => homeHead({ experienceList: [], ...translationFor(preferredLanguage) })],
    [educationHandler, (preferredLanguage: PreferredLanguage) => educationHead({ educationList: [], ...translationFor(preferredLanguage) })],
    [contactHandler, (preferredLanguage: PreferredLanguage) => contactHead(translationFor(preferredLanguage))],
  ] as const;

  for (const [handler, headFor] of pages) {
    for (const preferredLanguage of ["en", "pl"] as const) {
      const head = headFor(preferredLanguage);
      const requested = head.links.find(({ type }) => type === "text/markdown");
      const canonical = head.links.find(({ rel }) => rel === "canonical")?.href;
      assert.isDefined(requested);
      assert.isDefined(canonical);

      const response = await handler({ request: new Request(requested!.href) });
      const responseLinks = response.headers.get("Link") ?? "";

      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.headers.get("Content-Location"), requested!.href);
      assert.include(responseLinks, `<${canonical}>; rel="canonical"`);
      assert.notInclude(responseLinks, "text/markdown");
      assert.notInclude(responseLinks, "hreflang");
    }
  }
});

it("the home twin serves the full indexable envelope as an English document", async () => {
  const response = await homeHandler({ request: new Request(absoluteUrl("/index.md")) });

  assert.strictEqual(response.status, 200);
  assert.strictEqual(response.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(response.headers.get("Content-Language"), "en");
  assert.strictEqual(response.headers.get("Content-Location"), "https://www.remiforge.dev/index.md");
  // The document never negotiates on the visitor's locale, so it publishes no Vary header
  assert.isNull(response.headers.get("Vary"));
  assert.strictEqual(response.headers.get("Cache-Control"), CACHEABLE_HEADERS["Cache-Control"]);
  assert.strictEqual(response.headers.get("X-Robots-Tag"), INDEXABLE_ROBOTS);

  const link = response.headers.get("Link") ?? "";
  assert.include(link, '<https://www.remiforge.dev/>; rel="canonical"');
  assert.include(link, "llms.txt");
  assert.notInclude(link, 'type="text/markdown"');
  assert.notInclude(link, "hreflang");

  const body = await response.text();
  assert.include(body, `canonical: "https://www.remiforge.dev/"`);
  assert.include(body, `title: "Remi Forge ● Web Developer in Rzeszów, Poland"`);
  assert.include(body, "## Experience");
  assert.include(body, "## Portfolio Projects");
  assert.strictEqual((body.match(/^# /gm) ?? []).length, 1);
});

it("the education twin resolves the school list dataset through the runtime", async () => {
  const response = await educationHandler({ request: new Request(absoluteUrl("/education.md")) });

  assert.strictEqual(response.status, 200);
  assert.strictEqual(response.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  const body = await response.text();
  assert.include(body, `canonical: "https://www.remiforge.dev/education"`);
  assert.include(body, "## Documents");
});

it("the experience twin renders the real page identity behind its canonical URL", async () => {
  const response = await experienceHandler({ request: new Request(absoluteUrl(experienceMarkdownPath(firstSlug))) });

  assert.strictEqual(response.status, 200);
  const body = await response.text();
  assert.include(body, `canonical: ${JSON.stringify(absoluteUrl(experiencePath(firstSlug)))}`);
  assert.strictEqual(response.headers.get("Content-Location"), `${absoluteUrl(experiencePath(firstSlug))}.md`);
});

it("an unknown slug is a noindex 404 that still names the queried twin", async () => {
  const response = await experienceHandler({ request: new Request(absoluteUrl("/no-such-page.md")) });

  assert.strictEqual(response.status, 404);
  assert.strictEqual(response.headers.get("Content-Language"), "en");
  assert.strictEqual(response.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(response.headers.get("Content-Location"), "https://www.remiforge.dev/no-such-page.md");
  assert.isNull(response.headers.get("Vary"));

  const body = await response.text();
  assert.include(body, "# Not Found");
  assert.include(body, "No page for this address.");
  assert.include(body, "https://www.remiforge.dev/llms.txt");
});

it("paths the twin route cannot represent are 404s without a fabricated location", async () => {
  const nested = await experienceHandler({ request: new Request(absoluteUrl("/parent/child.md")) });
  assert.strictEqual(nested.status, 404);
  assert.isNull(nested.headers.get("Content-Location"));

  const malformed = await experienceHandler({ request: new Request(absoluteUrl("/%zz.md")) });
  assert.strictEqual(malformed.status, 404);
  assert.isNull(malformed.headers.get("Content-Location"));
});

it("the detail twin the home page links to is the document the detail route answers", async () => {
  const home = await (await homeHandler({ request: new Request(absoluteUrl("/index.md")) })).text();
  const advertised = absoluteUrl(experienceMarkdownPath(firstSlug));

  assert.include(home, advertised, "the home twin must advertise the detail twin a crawler can fetch");

  const detail = await experienceHandler({ request: new Request(advertised) });

  assert.strictEqual(detail.status, 200);
  assert.include(await detail.text(), `canonical: ${JSON.stringify(absoluteUrl(experiencePath(firstSlug)))}`);
  assert.strictEqual(detail.headers.get("Content-Location"), advertised);
});

it("markdown document endpoints answer HEAD with GET metadata and no body", async () => {
  const documents = [
    [homeHandler, absoluteUrl("/index.md")],
    [educationHandler, absoluteUrl("/education.md")],
    [contactHandler, absoluteUrl("/contact.md")],
    [experienceHandler, absoluteUrl(experienceMarkdownPath(firstSlug))],
  ] as const;

  for (const [handler, url] of documents) {
    const get = await handler({ request: new Request(url) });
    const head = await handler({ request: new Request(url, { method: "HEAD" }) });

    assert.strictEqual(head.status, get.status, url);
    assert.deepStrictEqual(Object.fromEntries(head.headers), Object.fromEntries(get.headers), url);
    assert.strictEqual(await head.text(), "", url);
  }
});
