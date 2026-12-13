import { assert, it } from "@effect/vitest";
import { vi } from "vite-plus/test";
import { pageGraph } from "../page-graphs";
import { HOME_URL, PERSON_DESCRIPTION, SITE_NAME } from "@/domain/site";
import { experiencePageAddress } from "@/domain/experience-address";
import { graphOf } from "@/testing/head";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { sampleEmployment, samplePortfolio as sampleExperience } from "@/testing/fixtures";
import type { Localizer, PageIdentity, Translate } from "@/domain/models";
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

const graphFor = (content: PageContent, overrides: Partial<PageIdentity> = {}, localizer: Localizer = testLocalizer("en")) => {
  const document = pageGraph({ ...localizer, ...pageIdentity(overrides) }, content);
  return graphOf({ meta: [{ "script:ld+json": document }], links: [] });
};

const experienceGraphFor = (experience: Experience) => graphFor({ type: "experience", experience });

it("the complete contact graph keeps site entities first and merges the contact relationship into the site person", () => {
  const graph = graphFor({ type: "contact" }, { canonical: "https://www.remiforge.dev/contact", title: "Contact" });
  const person = nodeOf(graph, "Person");
  const contactPoint = nodeOf(graph, "ContactPoint");

  assert.deepStrictEqual(
    graph.slice(0, 2).map((node) => node["@type"]),
    ["WebSite", "Person"]
  );
  assert.isNotEmpty(graph[0]?.["@id"]);
  assert.isNotEmpty(person?.["@id"]);
  assert.strictEqual(person?.["name"], "Remi Forge");
  assert.strictEqual(person?.["description"], testLocalizer("en").translate(PERSON_DESCRIPTION));
  assert.deepStrictEqual(person?.["contactPoint"], { "@id": contactPoint?.["@id"] });
  assert.strictEqual(graph.filter((node) => node["@id"] === person?.["@id"]).length, 1);
});

it("reuses invariant site entities without leaking page-specific person relationships", () => {
  const source = testLocalizer("en");
  const translate = vi.fn<Translate>(source.translate);
  const localizer = { ...source, translate };
  const contact = { canonical: "https://www.remiforge.dev/contact", title: "Contact" };
  const siteNameReads = () => translate.mock.calls.filter(([text]) => text === SITE_NAME).length;

  const first = graphFor({ type: "contact" }, contact, localizer);
  const readsAfterFirst = siteNameReads();
  const second = graphFor({ type: "contact" }, contact, localizer);

  assert.deepStrictEqual(second, first);
  assert.strictEqual(readsAfterFirst, 2, "the WebSite and Person each translate the site name once");
  assert.strictEqual(siteNameReads(), readsAfterFirst, "the second graph reuses invariant site copy");

  const education = graphFor({ type: "education", educationList: [] }, { canonical: "https://www.remiforge.dev/education", title: "Education" }, localizer);
  assert.isUndefined(nodeOf(education, "Person")?.["contactPoint"]);
});

it("the experience page graph publishes SoftwareSourceCode only for a valid repository", () => {
  for (const gitHubLink of ["javascript:alert(1)", undefined]) {
    const nodes = experienceGraphFor({ ...sampleExperience, gitHubLink });

    assert.isDefined(nodeOf(nodes, "CreativeWork"));
    assert.isUndefined(nodeOf(nodes, "SoftwareSourceCode"));
    assert.notInclude(JSON.stringify(nodes), "javascript:");
  }
});

it("portfolio project pages share one identified primary image between the page and creative work", () => {
  const graph = experienceGraphFor(sampleExperience);
  const page = nodeOf(graph, "WebPage");
  const work = nodeOf(graph, "SoftwareSourceCode");
  const image = nodeOf(graph, "ImageObject");
  const reference = { "@id": image?.["@id"] };

  assert.isDefined(image?.["@id"]);
  assert.isNotEmpty(image?.url);
  assert.isNotEmpty(image?.caption);
  assert.deepStrictEqual(page?.primaryImageOfPage, reference);
  assert.deepStrictEqual(work?.image, reference);
  assert.strictEqual(graph.filter((node) => node["@type"] === "ImageObject").length, 1);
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

it("the overview graph connects its profile to non-empty experience collections", () => {
  const graph = graphFor(
    { type: "overview", experienceList: [sampleEmployment, sampleExperience] },
    { title: "Home", description: "A home page.", canonical: HOME_URL }
  );
  const collections = graph.filter((node) => node["@type"] === "Collection");

  assert.deepStrictEqual(
    nodeOf(graph, "ProfilePage")?.hasPart,
    collections.map(({ "@id": id }) => ({ "@id": id }))
  );
  assert.deepStrictEqual(
    collections.map((node) => node["@id"]),
    [`${HOME_URL}#experience-list`, `${HOME_URL}#portfolio-list`]
  );
  const listedPages = collections.flatMap((collection) => collection.hasPart as ReadonlyArray<Record<string, unknown>>);
  assert.deepStrictEqual(
    listedPages.map((page) => page["@id"]),
    [sampleEmployment, sampleExperience].map((experience) => experiencePageAddress(experience.slug).canonical)
  );
  for (const page of listedPages) {
    assert.strictEqual(page["@type"], "WebPage");
    assert.strictEqual(page.url, page["@id"]);
    assert.isNotEmpty(page.name);
  }
});

it("empty collections leave no empty JSON-LD arrays, collection nodes or misleading main entities", () => {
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
  assert.isUndefined(nodeOf(education, "CollectionPage")?.mainEntity);
});

it("uses the authored person as publisher and keeps real employer organizations", () => {
  const home = graphFor({ type: "overview", experienceList: [] });
  const personId = nodeOf(home, "Person")?.["@id"];
  assert.isNotEmpty(personId);
  assert.deepStrictEqual(nodeOf(home, "WebSite")?.publisher, { "@id": personId });
  assert.isUndefined(nodeOf(home, "Organization"));

  const project = experienceGraphFor(sampleExperience);
  assert.deepStrictEqual(nodeOf(project, "SoftwareSourceCode")?.publisher, { "@id": personId });
  assert.isUndefined(nodeOf(project, "Organization"));

  const employment = experienceGraphFor({ ...sampleExperience, kind: "employment" });
  const employer = nodeOf(employment, "Organization");
  const role = nodeOf(employment, "EmployeeRole");
  assert.strictEqual(employer?.name, "Sample Co");
  assert.deepStrictEqual(employer?.member, { "@id": role?.["@id"] });
  assert.deepStrictEqual(role?.member, { "@id": personId });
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

  const page = nodeOf(nodes, "CollectionPage");
  const school = nodeOf(nodes, "EducationalOrganization");
  const person = nodeOf(nodes, "Person");
  const schoolReference = { "@id": school?.["@id"] };
  assert.strictEqual(school?.description, `${"A".repeat(170)} studied Computer Science.`);
  assert.deepStrictEqual(page?.mainEntity, [schoolReference]);
  assert.deepStrictEqual(person?.["alumniOf"], [schoolReference]);
});
