import { assert, it } from "@effect/vitest";
import { AI_INDEX_LINK, AI_INDEX_LINK_HEADER, aiIndexLinkHeader, joinLinkHeader, AI_INDEX } from "@/domain/links";

it("a link serializes as a URI-reference with its parameters in a fixed order", () => {
  assert.strictEqual(joinLinkHeader([{ rel: "canonical", href: "https://www.remiforge.dev/" }]), '<https://www.remiforge.dev/>; rel="canonical"');
  // The order is rel, type, title whether or not the declaring literal listed them in it,
  // so two responses advertising the same links are byte-equal regardless of how each was written
  assert.strictEqual(
    joinLinkHeader([{ rel: "alternate", type: "text/markdown", href: "https://www.remiforge.dev/index.md" }]),
    '<https://www.remiforge.dev/index.md>; rel="alternate"; type="text/markdown"'
  );
  assert.strictEqual(
    joinLinkHeader([{ rel: "alternate", type: "text/plain", title: "llms.txt", href: "https://www.remiforge.dev/llms.txt" }]),
    '<https://www.remiforge.dev/llms.txt>; rel="alternate"; type="text/plain"; title="llms.txt"'
  );
});

it("quoted Link parameters cannot escape their values", () => {
  assert.strictEqual(
    joinLinkHeader([{ rel: "alternate", href: "https://www.remiforge.dev/llms.txt", title: 'A "quoted" \\ title' }]),
    '<https://www.remiforge.dev/llms.txt>; rel="alternate"; title="A \\"quoted\\" \\\\ title"'
  );
});

it("the AI index links project into the head and Link header with spec-compliant relations", () => {
  assert.strictEqual(AI_INDEX_LINK_HEADER, '<https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt"');
  assert.strictEqual(AI_INDEX_LINK_HEADER, joinLinkHeader([AI_INDEX_LINK]));
});

it("discovery response headers omit the document currently being served", () => {
  assert.strictEqual(aiIndexLinkHeader(AI_INDEX.url), "");
});
