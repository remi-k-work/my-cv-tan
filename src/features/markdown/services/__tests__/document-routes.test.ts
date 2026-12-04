import { assert, it } from "@effect/vitest";
import { absoluteUrl, experiencePath, experienceTwinPath } from "@/domain/urls";
import { Route as ContactMdRoute } from "@/routes/contact[.]md";
import { Route as EducationMdRoute } from "@/routes/education[.]md";
import { Route as ExperienceMdRoute } from "@/routes/{$slug}[.]md";
import { Route as HomeMdRoute } from "@/routes/index[.]md";
import { machineDocumentRouteHandler } from "@/testing/machine-document-route";
import { contactHead, educationHead, homeHead } from "@/features/document-head/domain/page-head";
import { initializeTranslations, testLocalizer } from "@/testing/translations";

await initializeTranslations();

import experienceEn from "@/assets/data/en/experience.json";

import type { SiteLanguage } from "@/domain/language";

// The routes are the public surface; read the handler each one actually binds
const homeHandler = machineDocumentRouteHandler(HomeMdRoute);
const educationHandler = machineDocumentRouteHandler(EducationMdRoute);
const contactHandler = machineDocumentRouteHandler(ContactMdRoute);
const experienceHandler = machineDocumentRouteHandler(ExperienceMdRoute);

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

  const detail = await experienceHandler({ request: new Request(absoluteUrl(experienceTwinPath(firstSlug))) });
  const detailCanonical = headerCanonical(detail.headers.get("Link"));

  assert.strictEqual(detailCanonical, absoluteUrl(experiencePath(firstSlug)));
  assert.include(await detail.text(), `canonical: ${JSON.stringify(detailCanonical)}`);
});

it("HTML heads advertise the single English Twin and responses do not claim it is a localized HTML page", async () => {
  const pages = [
    [homeHandler, (language: SiteLanguage) => homeHead({ experienceList: [], ...testLocalizer(language) })],
    [educationHandler, (language: SiteLanguage) => educationHead({ educationList: [], ...testLocalizer(language) })],
    [contactHandler, (language: SiteLanguage) => contactHead(testLocalizer(language))],
  ] as const;

  for (const [handler, headFor] of pages) {
    for (const language of ["en", "pl"] as const) {
      const head = headFor(language);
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
