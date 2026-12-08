import { assert, it } from "@effect/vitest";
import { contactGraph, educationGraph, experienceGraph, homeGraph } from "../page-graphs";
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
import { personEdge, siteNodes } from "../structured-data";
import { nodeOf } from "@/testing/head";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experienceScreenshot } from "@/features/experience/domain/page-identity";
import type { Experience } from "@/features/experience/domain/models";

await initializeTranslations();

const screenshot = experienceScreenshot(sampleExperience.imageName);
const experienceGraphFor = (experience: Experience) =>
  experienceGraph({
    experience,
    canonical: "https://www.remiforge.dev/sample-role",
    title: "Full-Stack Developer",
    description: "Built things with care.",
    screenshot,
    ...testLocalizer("en"),
  });

it("experienceGraph publishes SoftwareSourceCode only for a valid repository", () => {
  for (const gitHubLink of ["javascript:alert(1)", undefined]) {
    const nodes = experienceGraphFor({ ...sampleExperience, gitHubLink });

    assert.isDefined(nodeOf(nodes, "CreativeWork"));
    assert.isUndefined(nodeOf(nodes, "SoftwareSourceCode"));
    assert.notInclude(JSON.stringify(nodes), "javascript:");
  }
});

it("experienceGraph publishes only validated, distinct page resources", () => {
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
  const home = homeGraph({
    title: "Home",
    description: "A home page.",
    canonical: HOME_URL,
    experienceList: [],
    ...testLocalizer("en"),
  });
  assert.isUndefined(nodeOf(home, "ProfilePage")?.hasPart);
  assert.isUndefined(nodeOf(home, "Collection"));

  const education = educationGraph({
    title: "Education",
    description: "Schools and certificates.",
    canonical: "https://www.remiforge.dev/education",
    educationList: [],
    ...testLocalizer("en"),
  });
  assert.deepStrictEqual(
    education.map((node) => node["@type"]),
    ["CollectionPage", "BreadcrumbList"]
  );
  assert.deepStrictEqual(nodeOf(education, "CollectionPage")?.mainEntity, { "@id": PERSON_ID });
});

it("omits the social-card image from static page graphs", () => {
  const identity = {
    title: "Contact",
    description: "Contact Remi.",
    canonical: "https://www.remiforge.dev/contact",
    ...testLocalizer("en"),
  };
  const graphs = [homeGraph({ ...identity, experienceList: [] }), educationGraph({ ...identity, educationList: [] }), contactGraph(identity)];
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

it("personEdge extends the site Person without moving its shared identity", () => {
  const node = personEdge({
    "@type": "Organization",
    "@id": "https://evil.test/#person",
    name: "Still Remi",
    worksFor: { "@id": "https://www.remiforge.edu/#org" },
  });

  assert.strictEqual(node["@type"], "Person");
  assert.strictEqual(node["@id"], PERSON_ID);
  assert.strictEqual(node.name, "Still Remi");
  assert.deepStrictEqual(node.worksFor, { "@id": "https://www.remiforge.edu/#org" });
});

it("experienceGraph normalizes role names and keeps employment resources on the WebPage", () => {
  const nodes = experienceGraphFor({
    ...sampleExperience,
    kind: "employment",
    role: "  Full-Stack\nDeveloper ",
    company: "Sample\t Co ",
    liveLink: "https://example.com/live",
    videoLink: "https://example.com/live",
    skillsUsed: ["TypeScript", " TypeScript\n ", "React"],
  });

  assert.deepStrictEqual(nodeOf(nodes, "WebPage")?.relatedLink, ["https://github.com/example/repo", "https://example.com/live"]);
  assert.strictEqual(nodeOf(nodes, "EmployeeRole")?.roleName, "Full-Stack Developer");
});

it("educationGraph preserves full school descriptions with normalized whitespace", () => {
  const longInfo = `${"A".repeat(170)}\n  studied Computer Science.`;
  const nodes = educationGraph({
    title: "Education",
    description: "Schools and certificates.",
    canonical: "https://www.remiforge.dev/education",
    educationList: [{ name: "Example University", year: "2020", location: "Poland", info: longInfo }],
    ...testLocalizer("en"),
  });

  assert.strictEqual(nodeOf(nodes, "EducationalOrganization")?.description, `${"A".repeat(170)} studied Computer Science.`);
});
