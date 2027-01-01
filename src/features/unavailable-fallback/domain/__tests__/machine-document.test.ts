import { assert, it } from "@effect/vitest";
import { SITEMAP_URL } from "@/domain/links";
import { unavailableMachineDocument } from "../machine-document";

it("the unavailable Machine document outcome is constructed from a Surface body and identity", () => {
  const document = unavailableMachineDocument({
    body: "<urlset/>",
    identity: { kind: "sitemap", contentLocation: SITEMAP_URL },
  });

  assert.deepStrictEqual(document, {
    kind: "sitemap",
    outcome: "unavailable",
    body: "<urlset/>",
    contentLocation: SITEMAP_URL,
  });
});
