import { assert, it } from "@effect/vitest";
import { personEdge } from "../nodes";
import { PERSON_ID } from "@/domain/site";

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
