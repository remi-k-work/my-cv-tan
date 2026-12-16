import { assert, it } from "@effect/vitest";
import { experiencePageProjection, experiencePageReference } from "@/features/experience/domain/page-projection";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { pageGraph } from "../page-graphs";
import { HOME_URL, PERSON_DESCRIPTION } from "@/domain/site";
import { experiencePageAddress } from "@/domain/experience-address";
import { graphOf } from "@/testing/head";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { sampleEmployment, samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { countPropertyReads } from "@/testing/property-reads";
import type { Localizer, PageIdentity } from "@/domain/models";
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

type StaticPageContent = Exclude<PageContent, { readonly type: "experience" }>;

const graphFor = (content: StaticPageContent, overrides: Partial<PageIdentity> = {}, localizer: Localizer = testLocalizer("en")) => {
  const document = pageGraph(localizer, { ...content, identity: pageIdentity(overrides) });
  return graphOf({ meta: [{ "script:ld+json": document }], links: [] });
};

const experienceGraphFor = (experience: Experience) => {
  const localizer = testLocalizer("en");
  const address = experiencePageAddress(experience.slug);
  const reference = experiencePageReference(experience, localizer, address);
  const identity = experiencePageProjection(experience, localizer, reference);
  const document = pageGraph(localizer, { type: "experience", experience, identity });
  return graphOf({ meta: [{ "script:ld+json": document }], links: [] });
};

it("the complete contact graph keeps site entities first and adds the contact relationship to the site person", () => {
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

it("the experience page graph publishes SoftwareSourceCode only for a valid repository", () => {
  for (const gitHubLink of ["javascript:alert(1)", undefined]) {
    const nodes = experienceGraphFor({ ...sampleExperience, gitHubLink });

    assert.isDefined(nodeOf(nodes, "CreativeWork"));
    assert.isUndefined(nodeOf(nodes, "SoftwareSourceCode"));
    assert.notInclude(JSON.stringify(nodes), "javascript:");
  }
});

it("every Experience subject shares its page identity and one identified primary image", () => {
  for (const [experience, subjectType] of [
    [sampleEmployment, "EmployeeRole"],
    [sampleExperience, "SoftwareSourceCode"],
  ] as const) {
    const graph = experienceGraphFor(experience);
    const page = nodeOf(graph, "WebPage");
    const subject = nodeOf(graph, subjectType);
    const image = nodeOf(graph, "ImageObject");
    const imageReference = { "@id": image?.["@id"] };

    assert.isDefined(image?.["@id"]);
    assert.isNotEmpty(image?.url);
    assert.isNotEmpty(image?.caption);
    assert.strictEqual(subject?.url, page?.url);
    assert.strictEqual(subject?.description, page?.description);
    assert.deepStrictEqual(subject?.mainEntityOfPage, { "@id": page?.["@id"] });
    assert.deepStrictEqual(page?.primaryImageOfPage, imageReference);
    assert.deepStrictEqual(subject?.image, imageReference);
    assert.strictEqual(graph.filter((node) => node["@type"] === "ImageObject").length, 1);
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

it("the overview graph connects its profile to non-empty experience collections", () => {
  const project = { ...sampleExperience, slug: "sample-project" };
  const graph = graphFor(
    { type: "overview", experienceList: [sampleEmployment, project] },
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
    [sampleEmployment, project].map((experience) => experiencePageAddress(experience.slug).canonical)
  );
  for (const page of listedPages) {
    assert.strictEqual(page["@type"], "WebPage");
    assert.strictEqual(page.url, page["@id"]);
    assert.isNotEmpty(page.name);
  }
});

it("overview and Discovery collections share Experience publication before projecting content", () => {
  let rejectedProjectionReads = 0;
  const countRejectedRead = () => {
    rejectedProjectionReads++;
  };
  const duplicate = countPropertyReads({ ...sampleEmployment, kind: "portfolio" as const }, ["role", "company"], countRejectedRead);
  const disallowed = countPropertyReads({ ...sampleEmployment, slug: "api/rpc/data" }, ["role", "company"], countRejectedRead);
  const experienceList = [sampleEmployment, duplicate, disallowed, { ...sampleExperience, slug: "sample-project" }];
  const graph = graphFor({ type: "overview", experienceList }, { title: "Home", description: "A home page.", canonical: HOME_URL });
  const listedCanonicals = graph
    .filter((node) => node["@type"] === "Collection")
    .flatMap((collection) => collection.hasPart as ReadonlyArray<Record<string, unknown>>)
    .map((page) => page["@id"]);
  const catalog = discoveryCatalog(experienceList);

  assert.deepStrictEqual(
    listedCanonicals,
    catalog.experiences.map(({ address }) => address.canonical)
  );
  assert.strictEqual(rejectedProjectionReads, 0);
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

it("page graphs omit absent optional fields instead of retaining undefined values", () => {
  const graphs = [
    graphFor({ type: "overview", experienceList: [] }),
    graphFor({ type: "education", educationList: [] }),
    graphFor({ type: "contact" }),
    experienceGraphFor({ ...sampleExperience, gitHubLink: undefined, liveLink: undefined, videoLink: undefined }),
  ];
  const assertDefined = (value: unknown): void => {
    assert.notStrictEqual(value, undefined);
    if (Array.isArray(value)) {
      for (const item of value) assertDefined(item);
    } else if (typeof value === "object" && value !== null) {
      for (const field of Object.values(value)) assertDefined(field);
    }
  };

  for (const graph of graphs) assertDefined(graph);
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
