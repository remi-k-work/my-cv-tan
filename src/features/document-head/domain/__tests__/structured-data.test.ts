import { assert, it } from "@effect/vitest";
import { PERSON_ID } from "@/domain/site";
import { graphOf } from "@/testing/head";
import { structuredDataGraph } from "../structured-data";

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
