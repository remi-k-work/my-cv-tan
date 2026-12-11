import { assert, it } from "@effect/vitest";
import { pageGraph } from "../page-graphs";
import { HOME_URL, PERSON_DESCRIPTION, PERSON_ID, WEBSITE_ID } from "@/domain/site";
import { graphOf } from "@/testing/head";
import { structuredDataGraph } from "../structured-data";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import type { PageIdentity } from "@/domain/models";
import type { Experience } from "@/features/experience/domain/models";
import type { PageContent } from "../page-content";

await initializeTranslations();

const nodeOf = (graph: ReadonlyArray<Record<string, unknown>>, type: string) => graph.find((node) => node["@type"] === type);

const pageIdentity = (overrides: Partial<PageIdentity> = {}) => ({
  title: "Full-Stack Developer",
  description: "Built things with care.",
  canonical: "https://www.remiforge.dev/sample-role",
  language: "en" as const,
  ...overrides,
});

const graphFor = (content: PageContent, overrides: Partial<PageIdentity> = {}) => {
  const document = pageGraph({ ...testLocalizer("en"), ...pageIdentity(overrides) }, content);
  return graphOf({ meta: [{ "script:ld+json": document }], links: [] });
};

const experienceGraphFor = (experience: Experience) => graphFor({ type: "experience", experience });

it("the complete contact graph keeps site entities first and merges the contact relationship into the site person", () => {
  const document = pageGraph(
    { ...testLocalizer("en"), ...pageIdentity({ canonical: "https://www.remiforge.dev/contact", title: "Contact" }) },
    { type: "contact" }
  );
  const graph = graphOf({ meta: [{ "script:ld+json": document }], links: [] });
  const person = graph[1];
  const contactPoint = nodeOf(graph, "ContactPoint");

  assert.deepStrictEqual(
    graph.slice(0, 2).map((node) => node["@type"]),
    ["WebSite", "Person"]
  );
  assert.strictEqual(graph[0]?.["@id"], WEBSITE_ID);
  assert.strictEqual(person?.["@id"], PERSON_ID);
  assert.strictEqual(person?.["name"], "Remi Forge");
  assert.strictEqual(person?.["description"], testLocalizer("en").translate(PERSON_DESCRIPTION));
  assert.deepStrictEqual(person?.["contactPoint"], { "@id": contactPoint?.["@id"] });
  assert.strictEqual(graph.filter((node) => node["@id"] === PERSON_ID).length, 1);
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
    ["WebSite", "Person", "CollectionPage", "BreadcrumbList"]
  );
  assert.deepStrictEqual(nodeOf(education, "CollectionPage")?.mainEntity, { "@id": PERSON_ID });
});

it("uses the authored person as publisher and keeps real employer organizations", () => {
  const home = graphFor({ type: "overview", experienceList: [] });
  assert.deepStrictEqual(nodeOf(home, "WebSite")?.publisher, { "@id": PERSON_ID });
  assert.isUndefined(nodeOf(home, "Organization"));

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
  const person = nodeOf(nodes, "Person");
  assert.strictEqual(school?.description, `${"A".repeat(170)} studied Computer Science.`);
  assert.strictEqual(person?.["@id"], PERSON_ID);
  assert.deepStrictEqual(person?.["alumniOf"], [{ "@id": school?.["@id"] }]);
});

it("structuredDataGraph merges nodes by @id, keeps anonymous nodes separate, and preserves first-occurrence order", () => {
  const document = structuredDataGraph([
    { "@type": "Person", "@id": PERSON_ID, name: "Remi Forge", description: "Keep." },
    { "@id": PERSON_ID, name: undefined, description: "A complete description." },
    { "@type": "ListItem", position: 1 },
    { "@type": "ListItem", position: 2 },
  ]);
  const graph = graphOf({ meta: [{ "script:ld+json": document }], links: [] });

  assert.strictEqual(document["@context"], "https://schema.org");
  assert.strictEqual(graph.length, 3);
  assert.strictEqual(graph[0]?.["name"], "Remi Forge");
  assert.strictEqual(graph[0]?.["description"], "A complete description.");
  assert.strictEqual(graph[1]?.["position"], 1);
  assert.strictEqual(graph[2]?.["position"], 2);
});
