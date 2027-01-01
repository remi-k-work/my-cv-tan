import { assert, it } from "@effect/vitest";
import { Array, Effect } from "effect";
import { beforeEach, vi } from "vite-plus/test";
import { BRANDED_TITLE, HOME_TITLE } from "@/domain/site";
import { UNAVAILABLE_COPY } from "@/features/unavailable-fallback/domain/page-head";
import { LocalizerResolutionError } from "@/domain/errors";
import { resolveLocalizer } from "@/lib/gt-translations";
import { canonicalHref, headTitle, metaContent } from "@/testing/head";
import { DocumentHead } from "../document-head";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { staticPageAddress } from "@/domain/pages";
import type { Localizer, Translate } from "@/domain/models";

vi.mock("@/lib/gt-translations", () => ({ resolveLocalizer: vi.fn<typeof resolveLocalizer>() }));

const identityTranslate = ((message: unknown) => message) as unknown as Translate;
const localizerFor = (language: Localizer["language"]): Localizer => ({ language, translate: identityTranslate });
const resolutionFailure = (message: string) => Effect.fail(new LocalizerResolutionError({ cause: new Error(message) }));

// Counts actual resolution attempts, because DocumentHead captures the resolution Effect when the service is built
const trackResolutions = (resolve: (language: Localizer["language"]) => Effect.Effect<Localizer, LocalizerResolutionError>) => {
  let attempts = 0;
  vi.mocked(resolveLocalizer).mockImplementation((language) =>
    Effect.suspend(() => {
      attempts += 1;
      return resolve(language);
    })
  );
  return () => attempts;
};

beforeEach(() => {
  vi.mocked(resolveLocalizer).mockReset();
  vi.mocked(resolveLocalizer).mockImplementation((language) => Effect.succeed(localizerFor(language)));
});

it.effect("repeated and equal match chains produce equal route state and head output", () => {
  const matches = [
    { loaderData: { language: "pl" }, status: "success" },
    { routeId: "/contact", fullPath: "/contact", loaderData: { type: "contact" }, params: {}, status: "success" },
  ] as const;
  const equalMatches = [
    { loaderData: { language: "pl" }, status: "success" },
    { routeId: "/contact", fullPath: "/contact", loaderData: { type: "contact" }, params: {}, status: "success" },
  ] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = yield* documentHead.state(matches);

    assert.deepStrictEqual(yield* documentHead.state(matches), state);
    assert.deepStrictEqual(yield* documentHead.state(equalMatches), state);

    const root = yield* documentHead.root(matches);
    assert.deepStrictEqual(yield* documentHead.root(matches), root);
    assert.deepStrictEqual(yield* documentHead.root(equalMatches), root);

    const page = yield* documentHead.page(matches);
    assert.deepStrictEqual(yield* documentHead.page(matches), page);
    assert.deepStrictEqual(yield* documentHead.page(equalMatches), page);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("source-language heads bypass dictionary resolution", () => {
  const resolutions = trackResolutions((language) => Effect.succeed(localizerFor(language)));
  const matches = [{ loaderData: { language: "en" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const first = yield* documentHead.root(matches);
    const second = yield* documentHead.root(matches);

    assert.strictEqual(second, first);
    assert.strictEqual(headTitle(first), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(resolutions(), 0);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("repeated and concurrent successful calls share one localizer resolution", () => {
  const resolutions = trackResolutions((language) => Effect.succeed(localizerFor(language)));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const [first, second] = yield* Effect.all([documentHead.root(matches), documentHead.root(matches)], { concurrency: "unbounded" });
    const third = yield* documentHead.root(matches);
    const fresh = yield* documentHead.root([...matches]);

    assert.strictEqual(second, first, "concurrent heads share the localized projection");
    assert.strictEqual(third, first, "the localized projection reuses its immutable root head");
    assert.strictEqual(fresh, first, "a fresh match chain reuses the shared resolution");
    assert.strictEqual(resolutions(), 1);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("translation failures use source copy and retry on each callback", () => {
  const resolutions = trackResolutions((language) => resolutionFailure(`Dictionary failure for ${language}`));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const first = yield* documentHead.root(matches);
    const repeated = yield* documentHead.root(matches);
    const next = yield* documentHead.root([...matches]);

    assert.strictEqual(headTitle(first), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(headTitle(repeated), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(repeated, first, "fallback source metadata is reused");
    assert.strictEqual(headTitle(next), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(resolutions(), 3);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("translation failures suppress indexable page metadata and response indexing together", () => {
  const resolutions = trackResolutions(() => resolutionFailure("Dictionary unavailable"));
  const matches = [
    { loaderData: { language: "pl" }, status: "success" },
    { routeId: "/contact", fullPath: "/contact", loaderData: { type: "contact" }, params: {}, status: "success" },
  ] as const;
  const address = staticPageAddress("/contact");

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = yield* documentHead.state(matches);
    const head = yield* documentHead.page(matches);
    const repeatedState = yield* documentHead.state(matches);

    assert.isFalse(state.indexable);
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(headTitle(head), BRANDED_TITLE(UNAVAILABLE_COPY.title));
    assert.strictEqual(canonicalHref(head), address.canonical);
    assert.isFalse(Array.some(head.meta, (tag) => "property" in tag || "script:ld+json" in tag));
    assert.deepStrictEqual(repeatedState, state);
    assert.strictEqual(resolutions(), 3, "each callback retries the failed resolution");
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("page heads follow the not-found, missing-content, non-indexable, and indexable branches from route facts", () => {
  const root = { loaderData: { language: "en" }, status: "success" } as const;
  const contactLeaf = { routeId: "/contact", fullPath: "/contact", params: {}, status: "success" } as const;
  const address = staticPageAddress("/contact");

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;

    const notFound = yield* documentHead.page([root, { ...contactLeaf, status: "notFound" }]);
    assert.deepStrictEqual(notFound, { meta: [], links: [] });

    for (const matches of [
      [root, { ...contactLeaf, loaderData: undefined }],
      [root, { ...contactLeaf, loaderData: { type: "unknown" } }],
      [root, { ...contactLeaf, loaderData: { type: "contact" }, status: "pending" }],
      [root, { ...contactLeaf, loaderData: { type: "contact" }, status: "error" }],
    ] as const) {
      const head = yield* documentHead.page(matches);

      assert.strictEqual(headTitle(head), BRANDED_TITLE(UNAVAILABLE_COPY.title));
      assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
      assert.strictEqual(canonicalHref(head), address.canonical);
      assert.isFalse(Array.some(head.meta, (tag) => "property" in tag || "script:ld+json" in tag));
    }

    const indexable = yield* documentHead.page([root, { ...contactLeaf, loaderData: { type: "contact" } }]);
    assert.strictEqual(metaContent(indexable, "robots"), INDEXABLE_ROBOTS);
    assert.strictEqual(canonicalHref(indexable), address.canonical);
    assert.isTrue(Array.some(indexable.meta, (tag) => "script:ld+json" in tag));
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("a failed resolution is not retained after concurrent reads", () => {
  const resolutions = trackResolutions((language) => resolutionFailure(`Dictionary failure for ${language}`));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const [first, second] = yield* Effect.all([documentHead.state(matches), documentHead.state(matches)], { concurrency: "unbounded" });
    const attemptsAfterConcurrent = resolutions();
    const later = yield* documentHead.state(matches);

    assert.deepStrictEqual(second, first);
    assert.deepStrictEqual(later, first);
    assert.isFalse(later.indexable);
    assert.isTrue(resolutions() > attemptsAfterConcurrent, "a later call retries the failed resolution");
  }).pipe(Effect.provide(DocumentHead.layer));
});
