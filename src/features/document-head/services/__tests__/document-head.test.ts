import { assert, it } from "@effect/vitest";
import { Array, Effect } from "effect";
import { beforeEach, vi } from "vite-plus/test";
import { BRANDED_TITLE, HOME_TITLE, UNAVAILABLE_COPY } from "@/domain/site";
import { LocalizerResolutionError } from "@/domain/errors";
import { resolveLocalizer } from "@/lib/gt-translations";
import { canonicalHref, headTitle, metaContent } from "@/testing/head";
import { DocumentHead } from "../document-head";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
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

it.effect("one match chain reuses its immutable route state", () => {
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = yield* documentHead.state(matches);

    assert.strictEqual(yield* documentHead.state(matches), state);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("deferred reads observe a resolution cached before they execute", () => {
  const matches = [{ loaderData: { language: "en" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const deferred = documentHead.state(matches);
    const resolved = yield* documentHead.state(matches);

    assert.strictEqual(yield* deferred, resolved);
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

it.effect("translation failures use source copy within one match chain and retry on the next", () => {
  const resolutions = trackResolutions((language) => resolutionFailure(`Dictionary failure for ${language}`));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const first = yield* documentHead.root(matches);
    const repeated = yield* documentHead.root(matches);
    const next = yield* documentHead.root([...matches]);

    assert.strictEqual(headTitle(first), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(repeated, first);
    assert.strictEqual(headTitle(next), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(resolutions(), 2);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("translation failures suppress indexable page metadata and response indexing together", () => {
  const resolutions = trackResolutions(() => resolutionFailure("Dictionary unavailable"));
  const matches = [
    { loaderData: { language: "pl" }, status: "success" },
    { loaderData: { type: "contact" }, params: {}, status: "success" },
  ] as const;
  const address = staticPageAddress("/contact");

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = yield* documentHead.state(matches);
    const head = yield* documentHead.page({ page: { type: "contact" }, address, matches });

    assert.isFalse(state.indexable);
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(headTitle(head), BRANDED_TITLE(UNAVAILABLE_COPY.title));
    assert.strictEqual(canonicalHref(head), address.canonical);
    assert.isFalse(Array.some(head.meta, (tag) => "property" in tag || "script:ld+json" in tag));
    assert.strictEqual(yield* documentHead.state(matches), state);
    assert.strictEqual(resolutions(), 1);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("concurrent and subsequent heads share one successfully resolved localizer", () => {
  const resolutions = trackResolutions((language) => Effect.succeed(localizerFor(language)));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const [first, second] = yield* Effect.all([documentHead.root(matches), documentHead.root(matches)], { concurrency: "unbounded" });
    const third = yield* documentHead.root(matches);

    assert.strictEqual(second, first, "concurrent heads share the localized projection");
    assert.strictEqual(third, first, "the localized projection reuses its immutable root head");
    assert.strictEqual(resolutions(), 1);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("concurrent reads share one fallback resolution per match chain", () => {
  const resolutions = trackResolutions((language) => resolutionFailure(`Dictionary failure for ${language}`));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const [first, second] = yield* Effect.all([documentHead.state(matches), documentHead.state(matches)], { concurrency: "unbounded" });
    const next = yield* documentHead.state([...matches]);

    assert.strictEqual(second, first);
    assert.notStrictEqual(next, first, "a new match chain retries the failed localizer resolution");
    assert.isFalse(first.indexable);
    assert.isFalse(next.indexable);
    assert.strictEqual(resolutions(), 2);
  }).pipe(Effect.provide(DocumentHead.layer));
});
