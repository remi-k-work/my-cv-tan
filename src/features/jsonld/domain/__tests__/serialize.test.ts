import { assert, it } from "@effect/vitest";
import { serializeGraph } from "../serialize";
import { PERSON_ID } from "@/domain/site";
import { graphOf } from "./fixtures";

it("serializeGraph merges nodes by @id, keeps anonymous nodes separate, and escapes <", () => {
  const merged = graphOf(
    serializeGraph([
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

  const script = serializeGraph([{ "@type": "Thing", name: "</script>" }]);
  assert.notInclude(script.children, "<");
  assert.include(script.children, "\\u003C");
});
