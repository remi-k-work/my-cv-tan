import { assert, it } from "@effect/vitest";
import { AI_INDEX_LINK_HEADER } from "@/domain/links";

it("the AI index links project into the head and Link header with spec-compliant relations", () => {
  assert.strictEqual(AI_INDEX_LINK_HEADER, '<https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt"');
});
