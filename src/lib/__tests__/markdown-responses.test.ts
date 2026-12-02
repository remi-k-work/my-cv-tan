import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import {
  INDEXABLE_ROBOTS,
  NOINDEX_FOLLOW,
  CACHEABLE_HEADERS,
  txtResponse,
  txtUnavailableResponse,
  mdNotFoundResponse,
  mdResponse,
  mdUnavailableResponse,
} from "@/lib/http";
import { CONTENT_SIGNAL } from "@/domain/constants";
import { absoluteUrl } from "@/domain/urls";

it("a Markdown twin is a fixed English source document", () => {
  const ok = mdResponse({
    body: "# Hi",
    canonical: "https://www.remiforge.dev/",
    markdownPath: "/index.md",
  });

  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(ok.headers.get("Content-Language"), "en");
  assert.isNull(ok.headers.get("Vary"));
  assert.strictEqual(ok.headers.get("X-Robots-Tag"), INDEXABLE_ROBOTS);
  assert.strictEqual(ok.headers.get("Cache-Control"), CACHEABLE_HEADERS["Cache-Control"]);
  assert.strictEqual(ok.headers.get("Content-Location"), "https://www.remiforge.dev/index.md");
  assert.strictEqual(
    ok.headers.get("Link"),
    '<https://www.remiforge.dev/>; rel="canonical", <https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt"'
  );
  assert.strictEqual(ok.headers.get("Content-Signal"), "search=yes, ai-input=yes, ai-train=yes");
  assert.strictEqual(ok.headers.get("X-Content-Type-Options"), "nosniff");
});

it("error responses advertise the AI indexes and name the source document", () => {
  const missing = mdNotFoundResponse("# Gone", Option.some("/gone.md"));
  assert.strictEqual(missing.status, 404);
  assert.strictEqual(missing.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(missing.headers.get("Content-Language"), "en");
  assert.strictEqual(missing.headers.get("Content-Location"), "https://www.remiforge.dev/gone.md");
  assert.strictEqual(missing.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.strictEqual(missing.headers.get("X-Content-Type-Options"), "nosniff");
  assert.isNull(missing.headers.get("Retry-After"));
  assert.strictEqual(missing.headers.get("Link"), '<https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt"');

  const unparseable = mdNotFoundResponse("# Gone", Option.none());
  assert.strictEqual(unparseable.status, 404);
  assert.isNull(unparseable.headers.get("Content-Location"));
  assert.include(unparseable.headers.get("Link") ?? "", "llms.txt");

  const unavailable = mdUnavailableResponse("# Temporarily unavailable", Option.some("/sample-role.md"));
  assert.strictEqual(unavailable.status, 503);
  assert.strictEqual(unavailable.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(unavailable.headers.get("Content-Language"), "en");
  assert.strictEqual(unavailable.headers.get("Content-Location"), "https://www.remiforge.dev/sample-role.md");
  assert.strictEqual(unavailable.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(unavailable.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.strictEqual(unavailable.headers.get("X-Content-Type-Options"), "nosniff");
  assert.strictEqual(unavailable.headers.get("Retry-After"), "300");
  assert.strictEqual(unavailable.headers.get("Link"), '<https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt"');
});

it("discovery text helpers set content types, indexing, cache, canonical, and discovery headers", () => {
  const txt = txtResponse("# Plain");
  assert.strictEqual(txt.status, 200);
  assert.strictEqual(txt.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.strictEqual(txt.headers.get("Content-Language"), "en");
  assert.isNull(txt.headers.get("Content-Location"));
  assert.strictEqual(txt.headers.get("Content-Signal"), CONTENT_SIGNAL);
  assert.strictEqual(txt.headers.get("X-Content-Type-Options"), "nosniff");

  const unavailableTxt = txtUnavailableResponse("Unavailable", absoluteUrl("/llms.txt"));
  assert.strictEqual(unavailableTxt.status, 503);
  assert.strictEqual(unavailableTxt.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.strictEqual(unavailableTxt.headers.get("Content-Location"), absoluteUrl("/llms.txt"));
  assert.strictEqual(unavailableTxt.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(unavailableTxt.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.strictEqual(unavailableTxt.headers.get("Retry-After"), "300");
  assert.strictEqual(unavailableTxt.headers.get("Content-Signal"), CONTENT_SIGNAL);
  assert.strictEqual(unavailableTxt.headers.get("X-Content-Type-Options"), "nosniff");
  assert.isNull(unavailableTxt.headers.get("Link"));

  const discovery = txtResponse("# Index", absoluteUrl("/llms.txt"));
  assert.strictEqual(discovery.status, 200);
  assert.strictEqual(discovery.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.strictEqual(discovery.headers.get("Cache-Control"), "public, max-age=3600, stale-while-revalidate=86400");
  assert.strictEqual(discovery.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
  assert.strictEqual(discovery.headers.get("X-Content-Type-Options"), "nosniff");
  assert.strictEqual(discovery.headers.get("Content-Location"), "https://www.remiforge.dev/llms.txt");
  assert.isNull(discovery.headers.get("Link"));
});
