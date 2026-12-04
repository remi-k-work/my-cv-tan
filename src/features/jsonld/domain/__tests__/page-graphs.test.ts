import { assert, it } from "@effect/vitest";
import { educationGraph, contactGraph, experienceGraph, homeGraph } from "../page-graphs";
import { CONTACT_EMAIL, EXPERIENCE_LIST_ID, GLOBAL_SOCIAL_IMAGE, HOME_URL, PERSON_ID, PORTFOLIO_LIST_ID, WEBSITE_ID } from "@/domain/site";
import { nodeOf } from "./fixtures";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { sampleEducation, samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experienceScreenshot } from "@/features/experience/domain/page-identity";
import type { SiteLanguage } from "@/domain/language";
import type { ExperienceList } from "@/features/experience/domain/models";

await initializeTranslations();

const language: SiteLanguage = "en";
const screenshot = experienceScreenshot(sampleExperience.imageName);

const employment: ExperienceList = [
  { kind: "employment", slug: "job-1", year: "2024", role: "Dev", company: "Co", txt: "Work.", skillsUsed: ["TypeScript"], imageName: "01" },
];
const projects: ExperienceList = [
  { kind: "portfolio", slug: "proj-1", year: "2025", role: "Art", company: "Co", txt: "Play.", skillsUsed: ["React"], imageName: "01" },
];

it("educationGraph assembles a CollectionPage with its school subgraph and the alumniOf edge", () => {
  const url = "https://www.remiforge.dev/education";
  const nodes = educationGraph({
    title: "Education",
    description: "Schools and certificates.",
    canonical: url,
    educationList: sampleEducation,
    ...testLocalizer(language),
  });

  const page = nodeOf(nodes, "CollectionPage");
  assert.isDefined(page);
  assert.deepStrictEqual(page?.isPartOf, { "@id": "https://www.remiforge.dev/#website" });
  assert.deepStrictEqual(page?.breadcrumb, { "@id": `${url}#breadcrumb` });
  assert.deepStrictEqual(page?.mainEntity, { "@id": "https://www.remiforge.dev/#person" });

  // Schools are organizations, not CreativeWorks, so they stay top-level and connect through alumni edges.
  const school = nodeOf(nodes, "EducationalOrganization");
  assert.deepStrictEqual(school, {
    "@type": "EducationalOrganization",
    "@id": `${url}#school-1`,
    name: "Pratt Institute",
    description: "Interactive Media.",
    address: "New York, US",
    alumni: { "@id": "https://www.remiforge.dev/#person" },
  });

  const person = nodeOf(nodes, "Person");
  assert.deepStrictEqual(person?.alumniOf, [{ "@id": `${url}#school-1` }]);
});

it("contactGraph assembles a ContactPage with a ContactPoint and person edge", () => {
  const nodes = contactGraph({
    title: "Contact",
    description: "Get in touch.",
    canonical: "https://www.remiforge.dev/contact",
    ...testLocalizer(language),
  });

  const page = nodeOf(nodes, "ContactPage");
  assert.isDefined(page);
  assert.deepStrictEqual(page?.mainEntity, { "@id": "https://www.remiforge.dev/#person" });

  const contactPoint = nodeOf(nodes, "ContactPoint");
  assert.isDefined(contactPoint);
  assert.strictEqual(contactPoint?.contactType, "author");
  assert.strictEqual(contactPoint?.url, "https://www.remiforge.dev/contact");
  assert.strictEqual(contactPoint?.email, CONTACT_EMAIL);
  assert.deepStrictEqual(contactPoint?.availableLanguage, ["en", "pl"]);

  const person = nodeOf(nodes, "Person");
  assert.deepStrictEqual(person?.contactPoint, { "@id": "https://www.remiforge.dev/contact#contact-point" });
});

it("experienceGraph assembles WebPage and the item node for a project", () => {
  const nodes = experienceGraph({
    experience: sampleExperience,
    ...testLocalizer(language),
    canonical: "https://www.remiforge.dev/sample-role",
    title: "Full-Stack Developer",
    description: "Built things with care.",
    screenshot,
  });

  const page = nodeOf(nodes, "WebPage");
  const project = nodeOf(nodes, "SoftwareSourceCode");

  assert.isDefined(page);
  assert.isDefined(project);

  // The page's subject is the item node itself: no intermediate Article duplicates it
  assert.deepStrictEqual(page?.mainEntity, { "@id": "https://www.remiforge.dev/sample-role#project" });
  assert.deepStrictEqual(project?.mainEntityOfPage, { "@id": "https://www.remiforge.dev/sample-role" });
  assert.deepStrictEqual(project?.creator, { "@id": "https://www.remiforge.dev/#person" });
  assert.strictEqual(project?.codeRepository, "https://github.com/example/repo");
  assert.strictEqual(project?.inLanguage, language);
  assert.strictEqual(project?.keywords, "TypeScript, React");
  assert.deepStrictEqual(project?.image, {
    "@type": "ImageObject",
    url: "https://www.remiforge.dev/images/01-a.webp",
    width: 1600,
    height: 900,
  });
});

it("experienceGraph drops a repository URL that is not http(s)", () => {
  const nodes = experienceGraph({
    experience: { ...sampleExperience, gitHubLink: "javascript:alert(1)" },
    ...testLocalizer(language),
    canonical: "https://www.remiforge.dev/sample-role",
    title: "Full-Stack Developer",
    description: "Built things with care.",
    screenshot,
  });

  // The source-code type is a claim that this page's code is published, so a repository URL the
  // site refuses to publish also removes the claim: the node is an ordinary creative work.
  const project = nodeOf(nodes, "CreativeWork");
  assert.isDefined(project);
  assert.isUndefined(nodeOf(nodes, "SoftwareSourceCode"));
  // The hostile scheme never reaches a crawler
  assert.isUndefined(project?.codeRepository);
  assert.notInclude(JSON.stringify(nodes), "javascript:");
});

it("experienceGraph drops the source-code type when the experience publishes no repository", () => {
  const nodes = experienceGraph({
    experience: { ...sampleExperience, gitHubLink: undefined },
    ...testLocalizer(language),
    canonical: "https://www.remiforge.dev/sample-role",
    title: "Full-Stack Developer",
    description: "Built things with care.",
    screenshot,
  });

  assert.isDefined(nodeOf(nodes, "CreativeWork"));
  assert.isUndefined(nodeOf(nodes, "SoftwareSourceCode"));
  // Empty collections are omitted from the published node rather than serialized as empty arrays.
  assert.isUndefined(nodeOf(nodes, "WebPage")?.relatedLink);
});

it("experienceGraph publishes only validated, distinct project resources", () => {
  const nodes = experienceGraph({
    experience: {
      ...sampleExperience,
      liveLink: "https://example.com/demo",
      videoLink: "javascript:alert(1)",
    },
    ...testLocalizer(language),
    canonical: "https://www.remiforge.dev/sample-role",
    title: "Full-Stack Developer",
    description: "Built things with care.",
    screenshot,
  });
  const page = nodeOf(nodes, "WebPage");
  const project = nodeOf(nodes, "SoftwareSourceCode");

  assert.deepStrictEqual(page?.relatedLink, ["https://example.com/demo"]);
  assert.isUndefined(project?.relatedLink);
  assert.notInclude(JSON.stringify(nodes), "javascript:");
});

it("experienceGraph uses EmployeeRole without claiming historical employment is current", () => {
  const employment = { ...sampleExperience, kind: "employment" as const, slug: "sample-job" };
  const nodes = experienceGraph({
    experience: employment,
    ...testLocalizer(language),
    canonical: "https://www.remiforge.dev/sample-job",
    title: "Web Developer",
    description: "Work.",
    screenshot,
  });

  const page = nodeOf(nodes, "WebPage");
  const role = nodeOf(nodes, "EmployeeRole");
  const employer = nodeOf(nodes, "Organization", "#organization");

  assert.isDefined(role);
  // The role stays the page's subject while Organization.member gives it the required employer context
  assert.deepStrictEqual(page?.mainEntity, { "@id": "https://www.remiforge.dev/sample-job#organization-role" });
  assert.deepStrictEqual(role?.member, { "@id": "https://www.remiforge.dev/#person" });
  assert.strictEqual(employer?.name, "Sample Co");
  assert.deepStrictEqual(employer?.member, { "@id": "https://www.remiforge.dev/sample-job#organization-role" });
  assert.isUndefined(role?.inLanguage);
  assert.notInclude(JSON.stringify(nodes), "startDate");
  assert.notInclude(JSON.stringify(nodes), "endDate");
  // The employee role is not claimed as current: no worksFor edge appears
  assert.isUndefined(nodeOf(nodes, "Person")?.worksFor);
});

it("homeGraph builds a ProfilePage linking site entities plus grouped collections", () => {
  const nodes = homeGraph({
    title: "Home",
    description: "A home page.",
    canonical: HOME_URL,
    experienceList: [...employment, ...projects],
    ...testLocalizer(language),
  });

  const profile = nodes.find((node) => node["@type"] === "ProfilePage");
  assert.deepStrictEqual(profile?.name, "Home");
  assert.deepStrictEqual(profile?.description, "A home page.");
  // The home page is the profile document, so its node shares the canonical URL every surface cites
  assert.strictEqual(profile?.["@id"], HOME_URL);
  assert.strictEqual(profile?.url, HOME_URL);
  assert.deepStrictEqual(profile?.mainEntity, { "@id": PERSON_ID });
  assert.deepStrictEqual(profile?.isPartOf, { "@id": WEBSITE_ID });
  assert.deepStrictEqual(profile?.hasPart, [{ "@id": EXPERIENCE_LIST_ID }, { "@id": PORTFOLIO_LIST_ID }]);
  // The homepage is the site root, so its page node has no redundant breadcrumb trail.
  assert.isUndefined(profile?.breadcrumb);

  const collections = nodes.filter((node) => node["@type"] === "Collection");
  assert.deepStrictEqual(
    collections.map((node) => node["@id"]),
    [EXPERIENCE_LIST_ID, PORTFOLIO_LIST_ID]
  );
  assert.deepStrictEqual(
    collections.map((node) => node.name),
    ["Experience", "Portfolio Projects"]
  );
  assert.deepStrictEqual(
    collections.map((node) => node.inLanguage),
    [language, language]
  );
  assert.deepStrictEqual(collections[0]?.hasPart, [
    { "@type": "WebPage", "@id": "https://www.remiforge.dev/job-1", url: "https://www.remiforge.dev/job-1", name: "Dev at Co" },
  ]);

  const empty = homeGraph({ title: "Home", description: "A home page.", canonical: HOME_URL, experienceList: [], ...testLocalizer(language) });
  assert.strictEqual(empty.filter((node) => node["@type"] === "Collection").length, 0);
  assert.isUndefined(nodeOf(empty, "ProfilePage")?.hasPart);
});

// --- The shared page-node pair ---

// Four page graphs lead with exactly this pair, so the @id the breadcrumb hangs from and the
// isPartOf edge are decided in one place. These tests pin the invariant the four of them rely on:
// the page node, its trail and the site entity they both reference stay one addressable graph.

const graph = educationGraph({
  title: "Education",
  description: "Schools and certificates.",
  canonical: "https://www.remiforge.dev/education",
  educationList: sampleEducation,
  ...testLocalizer("pl"),
});

// Every subpage assembler's first two nodes: the page node, then its trail.
const subpagePairs: ReadonlyArray<ReadonlyArray<Record<string, unknown>>> = [
  graph,
  contactGraph({
    title: "Contact",
    description: "Get in touch.",
    canonical: "https://www.remiforge.dev/contact",
    ...testLocalizer(language),
  }),
  experienceGraph({
    experience: sampleExperience,
    ...testLocalizer(language),
    canonical: "https://www.remiforge.dev/sample-role",
    title: "Full-Stack Developer",
    description: "Built things with care.",
    screenshot,
  }),
];

it("every subpage graph leads with the page node and its breadcrumb trail under one canonical address", () => {
  // With an empty school list the education assembler emits the pair and nothing else.
  const bare = educationGraph({
    title: "Education",
    description: "Schools and certificates.",
    canonical: "https://www.remiforge.dev/education",
    educationList: [],
    ...testLocalizer("pl"),
  });

  assert.deepStrictEqual(
    bare.map((node) => node["@type"]),
    ["CollectionPage", "BreadcrumbList"]
  );
  // The empty school list only drops the school subgraph: the page node keeps its main entity
  assert.deepStrictEqual(nodeOf(bare, "CollectionPage")?.mainEntity, { "@id": "https://www.remiforge.dev/#person" });

  // Walk the three shapes the real callers use — CollectionPage, ContactPage and WebPage.
  for (const nodes of subpagePairs) {
    const page = nodes[0];

    // The page node comes first and its trail second, so a parser reads page-entity-first
    assert.notStrictEqual(page?.["@type"], "BreadcrumbList");
    assert.strictEqual(nodes[1]?.["@type"], "BreadcrumbList");
    // A node whose only URL spelling is a host-rooted @id costs a parser a second lookup, so the
    // page node carries the absolute URL of the page it describes, spelled exactly as its @id
    assert.strictEqual(page?.["url"], page?.["@id"]);
    assert.isString(page?.["url"]);
    // The trail hangs off the page's @id as a fragment and the page references it by @id rather
    // than embedding it, so the pair is one addressable entity a single parse pass resolves
    assert.deepStrictEqual(page?.["breadcrumb"], { "@id": `${String(page?.["@id"])}#breadcrumb` });
    assert.strictEqual(nodes[1]?.["@id"], `${String(page?.["@id"])}#breadcrumb`);
    assert.isUndefined(page?.["itemListElement"]);
  }

  // The education graph in Polish also pins the site membership, language and main entity
  const page = nodeOf(graph, "CollectionPage");
  assert.strictEqual(page?.["@id"], "https://www.remiforge.dev/education");
  assert.deepStrictEqual(page?.isPartOf, { "@id": "https://www.remiforge.dev/#website" });
  assert.strictEqual(page?.inLanguage, "pl");
  assert.deepStrictEqual(page?.mainEntity, { "@id": "https://www.remiforge.dev/#person" });
});

it("static page graphs publish primaryImageOfPage matching the global social image", () => {
  const expectedImage = {
    "@type": "ImageObject",
    url: GLOBAL_SOCIAL_IMAGE.src,
    width: GLOBAL_SOCIAL_IMAGE.width,
    height: GLOBAL_SOCIAL_IMAGE.height,
  };

  const home = nodeOf(homeGraph({ title: "Home", description: "Home.", canonical: HOME_URL, experienceList: [], ...testLocalizer(language) }), "ProfilePage");
  const education = nodeOf(
    educationGraph({
      title: "Education",
      description: "Education.",
      canonical: "https://www.remiforge.dev/education",
      educationList: [],
      ...testLocalizer(language),
    }),
    "CollectionPage"
  );
  const contact = nodeOf(
    contactGraph({
      title: "Contact",
      description: "Contact.",
      canonical: "https://www.remiforge.dev/contact",
      ...testLocalizer(language),
    }),
    "ContactPage"
  );

  assert.deepStrictEqual(home?.primaryImageOfPage, expectedImage);
  assert.deepStrictEqual(education?.primaryImageOfPage, expectedImage);
  assert.deepStrictEqual(contact?.primaryImageOfPage, expectedImage);
});

it("experienceGraph exposes validated gitHubLink on employment WebPage.relatedLink and normalizes the role name", () => {
  const nodes = experienceGraph({
    experience: {
      ...sampleExperience,
      kind: "employment",
      slug: "sample-job",
      role: "  Full-Stack\nDeveloper ",
      company: "Sample\t Co ",
      liveLink: "https://example.com/live",
      videoLink: "https://example.com/live",
      skillsUsed: ["TypeScript", " TypeScript\n ", "React"],
    },
    ...testLocalizer(language),
    canonical: "https://www.remiforge.dev/sample-job",
    title: "Full-Stack Developer at Sample Co",
    description: "Built things with care.",
    screenshot,
  });

  const page = nodeOf(nodes, "WebPage");
  const role = nodeOf(nodes, "EmployeeRole");

  assert.deepStrictEqual(page?.relatedLink, ["https://github.com/example/repo", "https://example.com/live"]);
  assert.strictEqual(role?.roleName, "Full-Stack Developer");
});

it("educationGraph preserves full unabridged school descriptions with normalized whitespace", () => {
  const longInfo = `${"A".repeat(170)}\n  studied Computer Science.`;
  const nodes = educationGraph({
    title: "Education",
    description: "Schools and certificates.",
    canonical: "https://www.remiforge.dev/education",
    educationList: [{ name: "Example University", year: "2020", location: "Poland", info: longInfo }],
    ...testLocalizer(language),
  });

  const school = nodeOf(nodes, "EducationalOrganization");
  assert.strictEqual(school?.description, `${"A".repeat(170)} studied Computer Science.`);
});
