import { assert, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/http";
import { CONTENT_SIGNAL } from "@/domain/discovery";
import { absoluteUrl } from "@/domain/urls";
import { txtResponse, txtUnavailableResponse } from "@/lib/http-response";
import { requireData, recoverDataFailure } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { mdNotFoundResponse, mdResponse, mdUnavailableResponse } from "../responses";
import { sampleEmployment } from "@/testing/fixtures";

it("a Markdown twin is a fixed English source document", () => {
  const ok = mdResponse({
    body: "# Hi",
    canonical: "https://www.remiforge.dev/",
    markdownPath: "/index.md",
  });

  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(ok.headers.get("Content-Language"), "en");
  // The response never varies on the visitor's locale, so it publishes no Vary header
  assert.isNull(ok.headers.get("Vary"));
  assert.strictEqual(ok.headers.get("X-Robots-Tag"), INDEXABLE_ROBOTS);
  assert.strictEqual(ok.headers.get("Content-Location"), "https://www.remiforge.dev/index.md");
  assert.strictEqual(
    ok.headers.get("Link"),
    '<https://www.remiforge.dev/>; rel="canonical", <https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt", <https://www.remiforge.dev/llms-full.txt>; rel="related"; type="text/plain"; title="llms-full.txt"'
  );
  assert.strictEqual(ok.headers.get("Content-Signal"), "search=yes, ai-input=yes, ai-train=yes");
  assert.strictEqual(ok.headers.get("X-Content-Type-Options"), "nosniff");
});

it("error responses advertise the AI indexes and name the source document", () => {
  // 404 twin advertises AI indexes so crawlers can navigate back to the graph.
  const missing = mdNotFoundResponse("# Gone", Option.some("/gone.md"));
  assert.strictEqual(missing.status, 404);
  assert.strictEqual(missing.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(missing.headers.get("Content-Language"), "en");
  assert.strictEqual(missing.headers.get("Content-Location"), "https://www.remiforge.dev/gone.md");
  assert.strictEqual(missing.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.strictEqual(missing.headers.get("X-Content-Type-Options"), "nosniff");
  assert.isNull(missing.headers.get("Retry-After"));
  assert.strictEqual(
    missing.headers.get("Link"),
    '<https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt", <https://www.remiforge.dev/llms-full.txt>; rel="related"; type="text/plain"; title="llms-full.txt"'
  );

  // Missing representation omits Content-Location.
  const unparseable = mdNotFoundResponse("# Gone", Option.none());
  assert.strictEqual(unparseable.status, 404);
  assert.isNull(unparseable.headers.get("Content-Location"));
  assert.include(unparseable.headers.get("Link") ?? "", "llms-full.txt");

  const unavailable = mdUnavailableResponse("# Temporarily unavailable", Option.some("/sample-role.md"));
  assert.strictEqual(unavailable.status, 503);
  assert.strictEqual(unavailable.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(unavailable.headers.get("Content-Language"), "en");
  assert.strictEqual(unavailable.headers.get("Content-Location"), "https://www.remiforge.dev/sample-role.md");
  assert.strictEqual(unavailable.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(unavailable.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.strictEqual(unavailable.headers.get("X-Content-Type-Options"), "nosniff");
  // Transient failure retry timing.
  assert.strictEqual(unavailable.headers.get("Retry-After"), "300");
  assert.strictEqual(
    unavailable.headers.get("Link"),
    '<https://www.remiforge.dev/llms.txt>; rel="describedby"; type="text/plain"; title="llms.txt", <https://www.remiforge.dev/llms-full.txt>; rel="related"; type="text/plain"; title="llms-full.txt"'
  );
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
  assert.include(unavailableTxt.headers.get("Link") ?? "", "https://www.remiforge.dev/llms-full.txt");
  assert.notInclude(unavailableTxt.headers.get("Link") ?? "", "<https://www.remiforge.dev/llms.txt>;");

  const discovery = txtResponse("# Index", absoluteUrl("/llms.txt"));
  assert.strictEqual(discovery.status, 200);
  assert.strictEqual(discovery.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.strictEqual(discovery.headers.get("Cache-Control"), "public, max-age=3600, stale-while-revalidate=86400");
  assert.strictEqual(discovery.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
  assert.strictEqual(discovery.headers.get("X-Content-Type-Options"), "nosniff");
  assert.strictEqual(discovery.headers.get("Content-Location"), "https://www.remiforge.dev/llms.txt");
  assert.strictEqual(discovery.headers.get("Link"), '<https://www.remiforge.dev/llms-full.txt>; rel="related"; type="text/plain"; title="llms-full.txt"');
});

it.effect("a failed experience-list decode is an error, while a valid missing slug is a 404 candidate", () =>
  Effect.gen(function* () {
    const decodeError = yield* Effect.flip(requireData(Option.none(), "experience list"));
    assert.strictEqual(decodeError._tag, "RequiredDataError");

    assert.deepStrictEqual(experienceFromList([], "missing"), Option.none());
    assert.deepStrictEqual(experienceFromList([sampleEmployment], "missing"), Option.none());
    assert.deepStrictEqual(experienceFromList([sampleEmployment], sampleEmployment.slug), Option.some(sampleEmployment));
  })
);

it.effect("required-content failures map to non-cacheable 503s and valid missing slugs map to 404s", () =>
  Effect.gen(function* () {
    const unavailableMarkdown = yield* requireData(Option.none(), "experience list").pipe(
      Effect.catchTag("RequiredDataError", () => Effect.succeed(mdUnavailableResponse("# Temporarily unavailable", Option.some("/sample-role.md"))))
    );
    assert.strictEqual(unavailableMarkdown.status, 503);
    assert.strictEqual(unavailableMarkdown.headers.get("Cache-Control"), "no-store");
    assert.strictEqual(unavailableMarkdown.headers.get("X-Robots-Tag"), "noindex, follow");

    const unavailableIndex = yield* recoverDataFailure(
      () => "[LLMS.TXT]",
      () => txtUnavailableResponse("Unavailable", absoluteUrl("/llms.txt"))
    )(requireData(Option.none(), "experience list"));
    assert.strictEqual(unavailableIndex.status, 503);
    assert.strictEqual(unavailableIndex.headers.get("Content-Type"), "text/plain; charset=utf-8");

    const noMatch = experienceFromList([], "missing");
    const notFound = Option.isNone(noMatch)
      ? mdNotFoundResponse("# Not Found", Option.some("/missing.md"))
      : mdResponse({ body: "# Found", canonical: "https://www.remiforge.dev/", markdownPath: "/index.md" });
    assert.strictEqual(notFound.status, 404);
    assert.strictEqual(notFound.headers.get("X-Robots-Tag"), "noindex, follow");
  })
);
