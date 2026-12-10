import { assert, it } from "@effect/vitest";
import { pageGraph } from "../page-graphs";
import {
  AVATAR,
  CONTACT_EMAIL,
  HOME_COUNTRY,
  HOME_LOCALITY,
  HOME_LOCATION,
  HOME_URL,
  JOB_TITLE,
  KNOWS_ABOUT,
  PERSON_DESCRIPTION,
  PERSON_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_LINKS,
  WEBSITE_ID,
} from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/language";
import { siteNodes } from "../structured-data";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experienceScreenshots } from "@/features/experience/domain/images";
import type { Localized, PageIdentity } from "@/domain/models";
import type { Experience } from "@/features/experience/domain/models";
import type { PageGraphContent } from "../page-graphs";

await initializeTranslations();

const nodeOf = (graph: ReadonlyArray<Record<string, unknown>>, type: string) => graph.find((node) => node["@type"] === type);

const screenshot = experienceScreenshots(sampleExperience.imageName)[0]!;

const pageIdentity = (overrides: Partial<Localized<PageIdentity>> = {}): Localized<PageIdentity> => ({
  title: "Full-Stack Developer",
  description: "Built things with care.",
  canonical: "https://www.remiforge.dev/sample-role",
  ...testLocalizer("en"),
  ...overrides,
});

const graphFor = (content: PageGraphContent, overrides: Partial<Localized<PageIdentity>> = {}) => pageGraph({ identity: pageIdentity(overrides), content });

const experienceGraphFor = (experience: Experience) => graphFor({ type: "experience", experience, screenshot });

const staticIdentity = (overrides: Partial<Localized<PageIdentity>> = {}) =>
  pageIdentity({ title: "Home", description: "A home page.", canonical: HOME_URL, ...overrides });

it("pageGraph selects exactly one page node type for every Page type", () => {
  const cases = [
    [{ type: "overview", experienceList: [] }, "ProfilePage"],
    [{ type: "education", educationList: [] }, "CollectionPage"],
    [{ type: "contact" }, "ContactPage"],
    [{ type: "experience", experience: sampleExperience, screenshot }, "WebPage"],
  ] as const;
  const pageNodeTypes = new Set(["ProfilePage", "CollectionPage", "ContactPage", "WebPage"]);

  for (const [content, type] of cases) {
    const graph = pageGraph({ identity: staticIdentity(), content });
    const pages = graph.filter((node) => typeof node["@type"] === "string" && pageNodeTypes.has(node["@type"] as string));

    assert.deepStrictEqual(
      pages.map((node) => node["@type"]),
      [type]
    );
  }
});

it("the experience page graph publishes SoftwareSourceCode only for a valid repository", () => {
  for (const gitHubLink of ["javascript:alert(1)", undefined]) {
    const nodes = experienceGraphFor({ ...sampleExperience, gitHubLink });

    assert.isDefined(nodeOf(nodes, "CreativeWork"));
    assert.isUndefined(nodeOf(nodes, "SoftwareSourceCode"));
    assert.notInclude(JSON.stringify(nodes), "javascript:");
  }
});

it("the experience page graph publishes only validated, distinct page resources", () => {
  const project = experienceGraphFor({
    ...sampleExperience,
    liveLink: "https://example.com/demo",
    videoLink: "javascript:alert(1)",
  });
  assert.deepStrictEqual(nodeOf(project, "WebPage")?.relatedLink, ["https://example.com/demo"]);
  assert.isUndefined(nodeOf(project, "SoftwareSourceCode")?.relatedLink);
  assert.notInclude(JSON.stringify(project), "javascript:");

  const employment = experienceGraphFor({
    ...sampleExperience,
    kind: "employment",
    liveLink: "https://example.com/live",
    videoLink: "https://example.com/live",
  });
  assert.deepStrictEqual(nodeOf(employment, "WebPage")?.relatedLink, ["https://github.com/example/repo", "https://example.com/live"]);

  const bare = experienceGraphFor({ ...sampleExperience, gitHubLink: undefined });
  assert.isUndefined(nodeOf(bare, "WebPage")?.relatedLink);
});

it("empty collections leave no empty JSON-LD arrays or collection nodes", () => {
  const home = graphFor({ type: "overview", experienceList: [] }, { title: "Home", description: "A home page.", canonical: HOME_URL });
  assert.isUndefined(nodeOf(home, "ProfilePage")?.hasPart);
  assert.isUndefined(nodeOf(home, "Collection"));

  const education = graphFor(
    { type: "education", educationList: [] },
    { title: "Education", description: "Schools and certificates.", canonical: "https://www.remiforge.dev/education" }
  );
  assert.deepStrictEqual(
    education.map((node) => node["@type"]),
    ["CollectionPage", "BreadcrumbList"]
  );
  assert.deepStrictEqual(nodeOf(education, "CollectionPage")?.mainEntity, { "@id": PERSON_ID });
});

it("omits the social-card image from static page graphs", () => {
  const identity = staticIdentity({ title: "Contact", description: "Contact Remi.", canonical: "https://www.remiforge.dev/contact" });
  const graphs = [
    pageGraph({ identity, content: { type: "overview", experienceList: [] } }),
    pageGraph({ identity, content: { type: "education", educationList: [] } }),
    pageGraph({ identity, content: { type: "contact" } }),
  ];
  const pageTypes = new Set(["ProfilePage", "CollectionPage", "ContactPage"]);

  for (const graph of graphs) {
    const page = graph.find(({ "@type": type }) => type !== undefined && pageTypes.has(type));
    assert.isDefined(page);
    assert.isUndefined(page.primaryImageOfPage);
  }
});

it("uses the authored person as publisher and keeps real employer organizations", () => {
  const site = siteNodes(testLocalizer("en").translate);
  assert.deepStrictEqual(nodeOf(site, "WebSite")?.publisher, { "@id": PERSON_ID });
  assert.isUndefined(nodeOf(site, "Organization"));

  const project = experienceGraphFor(sampleExperience);
  assert.deepStrictEqual(nodeOf(project, "SoftwareSourceCode")?.publisher, { "@id": PERSON_ID });
  assert.isUndefined(nodeOf(project, "Organization"));

  const employment = experienceGraphFor({ ...sampleExperience, kind: "employment" });
  const employer = nodeOf(employment, "Organization");
  const role = nodeOf(employment, "EmployeeRole");
  assert.strictEqual(employer?.name, "Sample Co");
  assert.deepStrictEqual(employer?.member, { "@id": role?.["@id"] });
  assert.deepStrictEqual(role?.member, { "@id": PERSON_ID });
  assert.isUndefined(role?.startDate);
  assert.isUndefined(role?.endDate);
});

it("siteNodes publish the shared website and person identities used by every page graph", () => {
  const nodes = siteNodes(testLocalizer("en").translate);
  const website = nodeOf(nodes, "WebSite");
  const person = nodeOf(nodes, "Person");
  const address = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY };

  assert.strictEqual(website?.["@id"], WEBSITE_ID);
  assert.strictEqual(website?.name, SITE_NAME);
  assert.strictEqual(website?.description, SITE_DESCRIPTION);
  assert.strictEqual(website?.url, HOME_URL);
  assert.deepStrictEqual(website?.inLanguage, SITE_LANGUAGES);
  assert.deepStrictEqual(website?.mainEntity, { "@id": PERSON_ID });

  assert.strictEqual(person?.["@id"], PERSON_ID);
  assert.strictEqual(person?.name, SITE_NAME);
  assert.strictEqual(person?.description, PERSON_DESCRIPTION);
  assert.strictEqual(person?.jobTitle, JOB_TITLE);
  assert.strictEqual(person?.email, CONTACT_EMAIL);
  assert.deepStrictEqual(person?.knowsAbout, KNOWS_ABOUT);
  assert.deepStrictEqual(person?.knowsLanguage, SITE_LANGUAGES);
  assert.deepStrictEqual(person?.sameAs, SOCIAL_LINKS);
  assert.deepStrictEqual(person?.address, address);
  assert.deepStrictEqual(person?.homeLocation, { "@type": "Place", name: HOME_LOCATION, address });
  assert.deepStrictEqual(person?.image, { "@type": "ImageObject", url: AVATAR.src, width: AVATAR.width, height: AVATAR.height });
});

it("the experience page graph normalizes role names", () => {
  const nodes = experienceGraphFor({ ...sampleExperience, kind: "employment", role: "  Full-Stack\nDeveloper " });

  assert.strictEqual(nodeOf(nodes, "EmployeeRole")?.roleName, "Full-Stack Developer");
});

it("the education page graph preserves full school descriptions with normalized whitespace", () => {
  const longInfo = `${"A".repeat(170)}\n  studied Computer Science.`;
  const nodes = graphFor(
    { type: "education", educationList: [{ name: "Example University", year: "2020", location: "Poland", info: longInfo }] },
    { title: "Education", description: "Schools and certificates.", canonical: "https://www.remiforge.dev/education" }
  );

  const school = nodeOf(nodes, "EducationalOrganization");
  assert.strictEqual(school?.description, `${"A".repeat(170)} studied Computer Science.`);
  assert.deepStrictEqual(nodeOf(nodes, "Person"), { "@type": "Person", "@id": PERSON_ID, alumniOf: [{ "@id": school?.["@id"] }] });
});
