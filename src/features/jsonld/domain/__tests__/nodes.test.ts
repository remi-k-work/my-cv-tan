// Direct unit tests for the schema.org JSON-LD node builders in ./nodes.
// Each builder is pure, so these tests assert the exact node shape without
// needing graph merge or serialization.

import { assert, it } from "@effect/vitest";
import {
  breadcrumb,
  collectionNode,
  collectionPartNode,
  contactPointNode,
  educationalOrganizationNode,
  experienceNode,
  imageObject,
  personEdge,
  siteNodes,
  webPageNode,
} from "../nodes";
import { jsonLdGraph } from "../serialize";
import { CONTACT_EMAIL, HOME_URL, PERSON_DESCRIPTION, PERSON_ID, PUBLISHER_ID, SITE_DESCRIPTION, WEBSITE_ID } from "@/domain/site";
import { STATIC_PAGES } from "@/domain/pages";
import { HOME_PATH } from "@/domain/constants";
import { sourceTranslate } from "@/lib/gt-translations";
import { initializeTranslations, testTranslate } from "@/testing/translations";
import { graphOf, nodeOf } from "./fixtures";
import type { SiteLanguage } from "@/domain/language";

// The breadcrumb's root label reads the primed static-page copy, so prime the dictionaries first
await initializeTranslations();

const language: SiteLanguage = "en";

const baseWebPageInput = {
  id: "https://www.remiforge.dev/test",
  url: "https://www.remiforge.dev/test",
  name: "Test Page",
  description: "A test page.",
  language: language,
};

it("webPageNode builds a WebPage node with optional fields conditionally included", () => {
  const node = webPageNode({
    type: "WebPage",
    ...baseWebPageInput,
    breadcrumb: true,
    mainEntity: { "@id": "https://www.remiforge.dev/#item" },
    primaryImageOfPage: { "@type": "ImageObject", url: "https://www.remiforge.dev/img.jpg", width: 100, height: 100 },
    relatedLinks: ["https://example.com/demo", "https://example.com/video"],
  });

  assert.deepStrictEqual(node, {
    "@type": "WebPage",
    "@id": "https://www.remiforge.dev/test",
    url: "https://www.remiforge.dev/test",
    name: "Test Page",
    description: "A test page.",
    inLanguage: language,
    isPartOf: { "@id": WEBSITE_ID },
    breadcrumb: { "@id": "https://www.remiforge.dev/test#breadcrumb" },
    mainEntity: { "@id": "https://www.remiforge.dev/#item" },
    primaryImageOfPage: { "@type": "ImageObject", url: "https://www.remiforge.dev/img.jpg", width: 100, height: 100 },
    relatedLink: ["https://example.com/demo", "https://example.com/video"],
  });
});

it("webPageNode omits undefined and empty optional fields", () => {
  const node = webPageNode({
    type: "ContactPage",
    ...baseWebPageInput,
    hasPart: [],
    relatedLinks: [],
  });
  assert.isUndefined(node.breadcrumb);
  assert.isUndefined(node.mainEntity);
  assert.isUndefined(node.primaryImageOfPage);
  assert.isUndefined(node.hasPart);
  assert.isUndefined(node.relatedLink);
});

it("collectionNode builds a Collection with parts and optional url", () => {
  const parts = [{ "@type": "WebPage", "@id": "https://www.remiforge.dev/a", url: "https://www.remiforge.dev/a", name: "A" }];
  const node = collectionNode({
    id: "https://www.remiforge.dev/#list",
    name: "List",
    language: language,
    parts,
    url: "https://www.remiforge.dev/list",
  });

  assert.deepStrictEqual(node, {
    "@type": "Collection",
    "@id": "https://www.remiforge.dev/#list",
    url: "https://www.remiforge.dev/list",
    name: "List",
    inLanguage: language,
    hasPart: parts,
  });
});

it("collectionNode omits an empty parts list instead of publishing an empty array", () => {
  const node = collectionNode({
    id: "https://www.remiforge.dev/#list",
    name: "List",
    language: language,
    parts: [],
  });

  assert.isUndefined(node.hasPart);
});

it("imageObject builds a sized ImageObject", () => {
  assert.deepStrictEqual(imageObject({ src: "https://www.remiforge.dev/img.jpg", width: 100, height: 200 }), {
    "@type": "ImageObject",
    url: "https://www.remiforge.dev/img.jpg",
    width: 100,
    height: 200,
  });
});

it("breadcrumb builds a two-item trail with the static-page home label", () => {
  const trail = breadcrumb(testTranslate(language), "https://www.remiforge.dev/test", "Test Page");

  assert.deepStrictEqual(trail, {
    "@type": "BreadcrumbList",
    "@id": "https://www.remiforge.dev/test#breadcrumb",
    itemListElement: [
      // The root crumb reuses the home page's static-page label, so the trail and the header nav
      // name the same destination exactly alike
      { "@type": "ListItem", position: 1, name: STATIC_PAGES[HOME_PATH].label, item: HOME_URL },
      { "@type": "ListItem", position: 2, name: "Test Page", item: "https://www.remiforge.dev/test" },
    ],
  });
});

it("breadcrumb uses the Polish label for pl", () => {
  const trail = breadcrumb(testTranslate("pl"), "https://www.remiforge.dev/test", "Strona");
  assert.deepStrictEqual(trail.itemListElement?.[0]?.name, "Strona główna");
});

it("personEdge extends the site Person with additional fields", () => {
  const node = personEdge({ worksFor: { "@id": "https://www.remiforge.edu/#org" } });

  assert.deepStrictEqual(node, {
    "@type": "Person",
    "@id": PERSON_ID,
    worksFor: { "@id": "https://www.remiforge.edu/#org" },
  });
});

it("personEdge cannot move the shared Person to a caller-supplied identity", () => {
  const node = personEdge({ "@type": "Organization", "@id": "https://evil.test/#person", name: "Still Remi" });

  assert.strictEqual(node["@type"], "Person");
  assert.strictEqual(node["@id"], PERSON_ID);
  assert.strictEqual(node.name, "Still Remi");
});

const itemInput = {
  kind: "portfolio" as const,
  id: "https://www.remiforge.dev/sample-role#project",
  url: "https://www.remiforge.dev/sample-role",
  role: "Full-Stack Developer",
  description: "Built things with care.",
  language: language,
  keywords: ["TypeScript", "React"],
} as const;

it("experienceNode builds the project node with its verified repository and sized image", () => {
  const image = imageObject({ src: "https://www.remiforge.dev/images/01-a.webp", width: 1600, height: 900 });
  const node = experienceNode({
    ...itemInput,
    image,
    repository: "https://github.com/example/repo",
  });

  assert.deepStrictEqual(node, {
    "@type": "SoftwareSourceCode",
    "@id": "https://www.remiforge.dev/sample-role#project",
    name: "Full-Stack Developer",
    description: "Built things with care.",
    image,
    url: "https://www.remiforge.dev/sample-role",
    mainEntityOfPage: { "@id": "https://www.remiforge.dev/sample-role" },
    inLanguage: language,
    creator: { "@id": PERSON_ID },
    publisher: { "@id": PUBLISHER_ID },
    keywords: "TypeScript, React",
    codeRepository: "https://github.com/example/repo",
  });
});

it("experienceNode omits an empty keyword list instead of publishing an empty string", () => {
  const node = experienceNode({ ...itemInput, keywords: [] });
  assert.isUndefined(node.keywords);
});

it("experienceNode drops the source-code claim and the image when neither is published", () => {
  const node = experienceNode(itemInput);

  // SoftwareSourceCode is a claim that this page's code is published, so it follows the validated
  // repository: without one the project is an ordinary creative work, not a link that 404s
  assert.strictEqual(node["@type"], "CreativeWork");
  assert.isUndefined(node.codeRepository);
  assert.isUndefined(node.image);
  // The rest of the claim is untouched: the node still identifies the page it describes
  assert.strictEqual(node.url, "https://www.remiforge.dev/sample-role");
  assert.deepStrictEqual(node.creator, { "@id": PERSON_ID });
});

it("experienceNode builds an EmployeeRole without a url, language or image", () => {
  const node = experienceNode({
    ...itemInput,
    kind: "employment",
    id: "https://www.remiforge.dev/sample-job#organization-role",
    url: "https://www.remiforge.dev/sample-job",
  });

  // schema.org Role has no inLanguage and carries no url: the WebPage node states the language,
  // and the role itself is the page node's mainEntity
  assert.deepStrictEqual(node, {
    "@type": "EmployeeRole",
    "@id": "https://www.remiforge.dev/sample-job#organization-role",
    roleName: "Full-Stack Developer",
    description: "Built things with care.",
    member: { "@id": PERSON_ID },
    mainEntityOfPage: { "@id": "https://www.remiforge.dev/sample-job" },
  });
});

it("domain node builders emit canonical EducationalOrganization, ContactPoint, and WebPage stubs", () => {
  assert.deepStrictEqual(
    educationalOrganizationNode({
      id: "https://www.remiforge.dev/education#school-1",
      name: "Pratt Institute",
      description: "Interactive Media.",
      address: "New York, US",
    }),
    {
      "@type": "EducationalOrganization",
      "@id": "https://www.remiforge.dev/education#school-1",
      name: "Pratt Institute",
      description: "Interactive Media.",
      address: "New York, US",
      alumni: { "@id": PERSON_ID },
    }
  );

  assert.deepStrictEqual(contactPointNode("https://www.remiforge.dev/contact#cp", "https://www.remiforge.dev/contact"), {
    "@type": "ContactPoint",
    "@id": "https://www.remiforge.dev/contact#cp",
    contactType: "author",
    url: "https://www.remiforge.dev/contact",
    availableLanguage: ["en", "pl"],
  });

  assert.deepStrictEqual(contactPointNode("https://www.remiforge.dev/contact#cp", "https://www.remiforge.dev/contact", "test@example.com"), {
    "@type": "ContactPoint",
    "@id": "https://www.remiforge.dev/contact#cp",
    contactType: "author",
    url: "https://www.remiforge.dev/contact",
    email: "test@example.com",
    availableLanguage: ["en", "pl"],
  });

  assert.deepStrictEqual(collectionPartNode("https://www.remiforge.dev/job", "Dev at Acme"), {
    "@type": "WebPage",
    "@id": "https://www.remiforge.dev/job",
    url: "https://www.remiforge.dev/job",
    name: "Dev at Acme",
  });
});

it("siteNodes publishes bilingual site entities and falls back safely with sourceTranslate", () => {
  const enGraph = graphOf(jsonLdGraph(siteNodes(testTranslate("en"))).children);
  assert.deepStrictEqual(nodeOf(enGraph, "WebSite")?.inLanguage, ["en", "pl"]);
  assert.strictEqual(nodeOf(enGraph, "Person")?.description, PERSON_DESCRIPTION);
  assert.strictEqual(nodeOf(enGraph, "Person")?.email, CONTACT_EMAIL);
  assert.deepStrictEqual(nodeOf(enGraph, "Organization")?.member, { "@id": PERSON_ID });

  const plGraph = graphOf(jsonLdGraph(siteNodes(testTranslate("pl"))).children);
  assert.strictEqual(nodeOf(plGraph, "WebSite")?.description, testTranslate("pl")(SITE_DESCRIPTION));
  assert.strictEqual(nodeOf(plGraph, "Person")?.jobTitle, "Programista Stron Internetowych");
  assert.deepStrictEqual(nodeOf(plGraph, "Person")?.homeLocation, {
    "@type": "Place",
    name: "Rzeszów, Polska",
    address: { "@type": "PostalAddress", addressLocality: "Rzeszów", addressCountry: "PL" },
  });

  const sourceGraph = graphOf(jsonLdGraph(siteNodes(sourceTranslate)).children);
  assert.strictEqual(nodeOf(sourceGraph, "Person")?.description, PERSON_DESCRIPTION);
});

it("jsonLdGraph merges nodes by @id, keeps anonymous nodes separate, and escapes <", () => {
  const merged = graphOf(
    jsonLdGraph([
      { "@type": "Person", "@id": PERSON_ID, name: "Remi Forge", description: "Keep." },
      { "@id": PERSON_ID, name: undefined, description: "</script><script>alert(1)</script>" },
      { "@type": "ListItem", position: 1 },
      { "@type": "ListItem", position: 2 },
    ]).children
  );

  assert.strictEqual(merged.length, 3);
  assert.strictEqual(merged[0]?.["name"], "Remi Forge");
  assert.strictEqual(merged[0]?.["description"], "</script><script>alert(1)</script>");
  assert.strictEqual(merged[1]?.["position"], 1);
  assert.strictEqual(merged[2]?.["position"], 2);

  const script = jsonLdGraph([{ "@type": "Thing", name: "</script>" }]);
  assert.notInclude(script.children, "<");
  assert.include(script.children, "\\u003C");
});
