import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { experiencePageAddress } from "@/domain/experience-address";
import { slugFromTwinUrl } from "../twin-address";

it("slugFromTwinUrl extracts only publishable Experience slugs and never throws on hostile input", () => {
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/benefit-finance.md"), Option.some("benefit-finance"));
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/benefit-finance.md?lang=pl"), Option.some("benefit-finance"));
  for (const address of [
    "https://x.test/%zz.md",
    "https://x.test/%E0%A4%A.md",
    "https://x.test/",
    "https://x.test/.md",
    "https://x.test/benefit-finance",
    "https://x.test/parent/benefit-finance.md",
    "https://x.test/parent%2Fbenefit-finance.md",
    "https://x.test/my%20project.md",
    "https://x.test/%20benefit-finance%20.md",
    "https://x.test/UPPERCASE.md",
    "https://x.test/api.md",
    "https://x.test/images.md",
  ]) {
    assert.deepStrictEqual(slugFromTwinUrl(address), Option.none(), `${address} must not resolve`);
  }
});

it("a published Experience Twin route parses back to the very slug it was built from", () => {
  for (const slug of ["a", "benefit-finance", "role-senior-2026"]) {
    assert.deepStrictEqual(slugFromTwinUrl(experiencePageAddress(slug).twinUrl), Option.some(slug), `${slug} twin route`);
  }
});
