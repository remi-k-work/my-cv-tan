import { assert, it } from "@effect/vitest";
import { CRAWL_ALLOW, CRAWL_DISALLOW, isCrawlablePath } from "../crawl-policy";
import { ROBOTS_TXT } from "../robots";
import { DISCOVERY_ENTRIES } from "../entries";

it("the Crawl policy owns what robots.txt disallows and what a Discovery document may advertise", () => {
  assert.include(ROBOTS_TXT, `Allow: ${CRAWL_ALLOW}`);
  // The fixture is a disallowed path so the predicate's whole job is under test, not a public path it would keep anyway
  for (const prefix of CRAWL_DISALLOW) {
    assert.include(ROBOTS_TXT, `Disallow: ${prefix}`, prefix);
    assert.isFalse(isCrawlablePath(`${prefix}rpc/data`), prefix);
  }
  assert.isTrue(isCrawlablePath("/education"));
});

it("no advertised Discovery entry points at a path crawlers may not fetch", () => {
  const advertised = [...DISCOVERY_ENTRIES.pages, ...DISCOVERY_ENTRIES.documents].map(({ canonical }) => new URL(canonical).pathname);

  assert.isAbove(advertised.length, 0, "there are public entries to advertise");
  for (const path of advertised) assert.isTrue(isCrawlablePath(path), path);
});
