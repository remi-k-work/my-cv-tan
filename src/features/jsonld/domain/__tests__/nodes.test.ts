import { assert, it } from "@effect/vitest";
import { personEdge, siteNodes } from "../nodes";
import { serializeGraph } from "../serialize";
import { CONTACT_EMAIL, PERSON_DESCRIPTION, PERSON_ID, SITE_DESCRIPTION } from "@/domain/site";
import { sourceTranslate } from "@/lib/gt-translations";
import { initializeTranslations, testTranslate } from "@/testing/translations";
import { graphOf, nodeOf } from "./fixtures";

await initializeTranslations();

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

it("siteNodes publishes bilingual site entities and falls back safely with sourceTranslate", () => {
  const enGraph = graphOf(serializeGraph(siteNodes(testTranslate("en"))).children);
  assert.deepStrictEqual(nodeOf(enGraph, "WebSite")?.inLanguage, ["en", "pl"]);
  assert.strictEqual(nodeOf(enGraph, "Person")?.description, PERSON_DESCRIPTION);
  assert.strictEqual(nodeOf(enGraph, "Person")?.email, CONTACT_EMAIL);
  assert.deepStrictEqual(nodeOf(enGraph, "Organization")?.member, { "@id": PERSON_ID });

  const plGraph = graphOf(serializeGraph(siteNodes(testTranslate("pl"))).children);
  assert.strictEqual(nodeOf(plGraph, "WebSite")?.description, testTranslate("pl")(SITE_DESCRIPTION));
  assert.strictEqual(nodeOf(plGraph, "Person")?.jobTitle, "Programista Stron Internetowych");
  assert.deepStrictEqual(nodeOf(plGraph, "Person")?.homeLocation, {
    "@type": "Place",
    name: "Rzeszów, Polska",
    address: { "@type": "PostalAddress", addressLocality: "Rzeszów", addressCountry: "PL" },
  });

  const sourceGraph = graphOf(serializeGraph(siteNodes(sourceTranslate)).children);
  assert.strictEqual(nodeOf(sourceGraph, "Person")?.description, PERSON_DESCRIPTION);
});
