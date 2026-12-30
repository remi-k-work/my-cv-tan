import { assert, it } from "@effect/vitest";
import { Array, Option, Order, String, pipe } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/page-paths";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { Route as ContactMdRoute } from "@/routes/contact[.]md";
import { Route as EducationMdRoute } from "@/routes/education[.]md";
import { Route as ExperienceMdRoute } from "@/routes/{$slug}[.]md";
import { Route as HomeMdRoute } from "@/routes/index[.]md";
import { machineDocumentRouteHandlers } from "@/testing/machine-document-route";
import { indexablePageHead } from "@/features/document-head/domain/page-head";
import { canonicalHref, twinHref } from "@/testing/head";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import experienceEn from "@/assets/data/en/experience.json";

await initializeTranslations();

// The routes are the public surface; read the handler each one actually binds
const { GET: homeHandler } = machineDocumentRouteHandlers(HomeMdRoute);
const { GET: educationHandler } = machineDocumentRouteHandlers(EducationMdRoute);
const { GET: contactHandler } = machineDocumentRouteHandlers(ContactMdRoute);
const { GET: experienceHandler } = machineDocumentRouteHandlers(ExperienceMdRoute);

const firstSlug = experienceEn[0].slug;

it("a served twin renders the English source document whatever the request asks for", async () => {
  const home = await (await homeHandler({ request: new Request("https://www.remiforge.dev/index.md?lang=pl") })).text();

  assert.include(home, "## Experience");
  assert.include(home, "## Portfolio Projects");
  assert.include(home, "## Related documents");
  assert.notInclude(home, "## Doświadczenie");
});

// Extracts the canonical URI reference from RFC 8288 Link header.
const headerCanonical = (header: string | null) =>
  pipe(
    Option.fromNullishOr(header),
    Option.flatMap((value) => Array.findFirst(String.split(value, ", "), (entry) => String.includes(entry, `rel="canonical"`))),
    Option.flatMap((entry) => String.match(entry, /^<([^>]+)>/)),
    Option.map(([, uri]) => uri),
    Option.getOrUndefined
  );

// The test builds its requests from the identities the head advertises; a head missing one is a test failure
const advertisedHref = (href: string | undefined) =>
  pipe(
    Option.fromNullishOr(href),
    Option.getOrThrowWith(() => new Error("Page head must advertise its canonical and Twin"))
  );

it("each HTML head's Twin link serves the same canonical identity it advertises", async () => {
  const localizer = testLocalizer("pl");
  const pages = [
    [homeHandler, indexablePageHead(localizer, { type: "overview", employment: [], portfolio: [], address: staticPageAddress(HOME_PATH) })],
    [educationHandler, indexablePageHead(localizer, { type: "education", educationList: [], address: staticPageAddress(EDUCATION_PATH) })],
    [contactHandler, indexablePageHead(localizer, { type: "contact", address: staticPageAddress(CONTACT_PATH) })],
  ] as const;

  for (const [handler, head] of pages) {
    const twinUrl = advertisedHref(twinHref(head));
    const canonical = advertisedHref(canonicalHref(head));

    const response = await handler({ request: new Request(twinUrl) });
    const links = pipe(
      response.headers.get("Link"),
      Option.fromNullishOr,
      Option.getOrElse(() => "")
    );

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.headers.get("Content-Location"), twinUrl);
    assert.strictEqual(response.headers.get("Content-Language"), "en");
    assert.strictEqual(response.headers.get("Cache-Control"), "public, max-age=3600, stale-while-revalidate=86400");
    assert.strictEqual(response.headers.get("X-Robots-Tag"), INDEXABLE_ROBOTS);
    assert.isNull(response.headers.get("Vary"));
    assert.strictEqual(headerCanonical(links), canonical);
    assert.notInclude(links, 'rel="alternate"');
    assert.notInclude(links, "hreflang");
    assert.include(await response.text(), `canonical: ${JSON.stringify(canonical)}`);

    const etag = pipe(
      response.headers.get("ETag"),
      Option.fromNullishOr,
      Option.getOrElse(() => "")
    );
    assert.match(etag, /^"[a-f0-9]{64}"$/);
    const notModified = await handler({ request: new Request(twinUrl, { headers: { "If-None-Match": etag } }) });
    assert.strictEqual(notModified.status, 304);
    assert.strictEqual(notModified.headers.get("ETag"), etag);
    assert.isNull(notModified.body);
  }

  const detailAddress = experiencePageAddress(firstSlug);
  const detail = await experienceHandler({ request: new Request(detailAddress.twinUrl) });
  const detailCanonical = headerCanonical(detail.headers.get("Link"));

  assert.strictEqual(detailCanonical, detailAddress.canonical);
  assert.include(await detail.text(), `canonical: ${JSON.stringify(detailCanonical)}`);
});

it("an unknown slug is a noindex 404 that still names the queried twin", async () => {
  const response = await experienceHandler({ request: new Request(absoluteUrl("/no-such-page.md")) });

  assert.strictEqual(response.status, 404);
  assert.strictEqual(response.headers.get("Content-Location"), "https://www.remiforge.dev/no-such-page.md");
  assert.strictEqual(response.headers.get("Content-Language"), "en");
  assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(response.headers.get("X-Robots-Tag"), "noindex, follow");

  const body = await response.text();
  assert.include(body, "# Not Found");
  assert.include(body, "No page for this address.");
  assert.include(body, 'lang: "en"');
  assert.notInclude(body, "canonical:");
  assert.include(body, "https://www.remiforge.dev/llms.txt");

  const facts: ReadonlyArray<string> = pipe(
    String.split(body, "---"),
    Array.get(1),
    Option.map((frontmatter) => String.split(String.trim(frontmatter), "\n")),
    Option.getOrElse(() => [])
  );
  assert.deepStrictEqual(
    Array.sort(
      Array.map(facts, (fact) => Array.headNonEmpty(String.split(fact, ":"))),
      Order.String
    ),
    ["author", "description", "lang", "title"]
  );

  const repeated = await experienceHandler({ request: new Request(absoluteUrl("/no-such-page.md")) });
  assert.notStrictEqual(repeated, response, "a reused envelope still returns an independent response");
  assert.strictEqual(repeated.headers.get("Content-Location"), response.headers.get("Content-Location"));
  assert.strictEqual(await repeated.text(), body);
});

it("paths the twin route cannot represent are 404s without a fabricated location", async () => {
  const nested = await experienceHandler({ request: new Request(absoluteUrl("/parent/child.md")) });
  assert.strictEqual(nested.status, 404);
  assert.isNull(nested.headers.get("Content-Location"));

  const malformed = await experienceHandler({ request: new Request(absoluteUrl("/%zz.md")) });
  assert.strictEqual(malformed.status, 404);
  assert.isNull(malformed.headers.get("Content-Location"));
});
