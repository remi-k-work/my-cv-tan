import { isNotFound } from "@tanstack/react-router";
import { assert, it } from "@effect/vitest";
import { Array, Cause, Deferred, Effect, Exit, Fiber, Layer, Option, Result } from "effect";
import { TestClock } from "effect/testing";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";
import { pageHighlights, sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { clientLoader, loadContact, loadEducation, loadIndex } from "../pages";
import { runServerPageLoader } from "../pages.server";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { ExperiencePublication } from "@/features/experience/services/publication";
import type { PageData } from "@/features/data/domain/page-data";

const sampleProject = { ...samplePortfolio, slug: "sample-project" };
const availableSource: PageData = {
  randomPageHighlights: Effect.succeedSome(pageHighlights),
  experienceList: Effect.succeedSome([sampleEmployment, sampleProject]),
  educationList: Effect.succeedSome(sampleEducation),
};

const availableDataLayer = Layer.succeed(Data, {
  randomPageHighlights: (language) => {
    assert.strictEqual(language, "en");
    return availableSource.randomPageHighlights;
  },
  experienceList: () => availableSource.experienceList,
  educationList: () => availableSource.educationList,
});

const expectConcurrentReads = Effect.fnUntraced(function* <A, E>(
  load: (source: PageData) => Effect.Effect<A, E, ExperiencePublication>,
  otherRead: "experienceList" | "educationList"
) {
  const highlightsStarted = yield* Deferred.make<void>();
  const otherStarted = yield* Deferred.make<void>();
  const release = yield* Deferred.make<void>();
  const gated = <T>(started: Deferred.Deferred<void>, value: T) =>
    Deferred.succeed(started, undefined).pipe(Effect.andThen(Deferred.await(release)), Effect.as(Option.some(value)));
  const source: PageData = {
    randomPageHighlights: gated(highlightsStarted, pageHighlights),
    experienceList: otherRead === "experienceList" ? gated(otherStarted, [sampleEmployment, sampleProject]) : availableSource.experienceList,
    educationList: otherRead === "educationList" ? gated(otherStarted, sampleEducation) : availableSource.educationList,
  };

  const running = yield* Effect.forkChild(load(source));
  const started = yield* Effect.forkChild(
    Effect.all([Deferred.await(highlightsStarted), Deferred.await(otherStarted)], { concurrency: "unbounded" }).pipe(Effect.timeoutOption("1 second"))
  );
  yield* TestClock.adjust("1 second");

  if (Option.isNone(yield* Fiber.join(started))) {
    yield* Fiber.interrupt(running);
    return assert.fail(`${otherRead} did not start until randomPageHighlights completed`);
  }

  yield* Deferred.succeed(release, undefined);
  yield* Fiber.join(running);
});

it.effect("overview and education loaders start their independent reads concurrently", () =>
  Effect.gen(function* () {
    yield* expectConcurrentReads((source) => loadIndex(source, Option.none()), "experienceList");
    yield* expectConcurrentReads(loadEducation, "educationList");
  }).pipe(Effect.provide(ExperiencePublication.layer))
);

it("abandoning a client loader interrupts its in-flight Effect", async () => {
  const abortController = new AbortController();
  let markStarted!: () => void;
  const started = new Promise<void>((resolve) => {
    markStarted = resolve;
  });
  let finalized = false;

  const pending = clientLoader(
    () =>
      Effect.sync(markStarted).pipe(
        Effect.andThen(Effect.never),
        Effect.ensuring(
          Effect.sync(() => {
            finalized = true;
          })
        )
      ),
    abortController.signal
  );

  await started;
  abortController.abort();

  const rejected = await pending.then(
    () => false,
    () => true
  );
  assert.isTrue(rejected);
  assert.isTrue(finalized);
});

it.effect("loadIndex publishes the same deduplicated, crawlable overview groups as Discovery", () => {
  const duplicate = { ...samplePortfolio, slug: sampleEmployment.slug, role: "Conflicting duplicate" };
  const disallowed = { ...samplePortfolio, slug: "api/rpc/data" };
  const experienceList = [sampleEmployment, duplicate, disallowed, sampleProject];
  const source: PageData = { ...availableSource, experienceList: Effect.succeedSome(experienceList) };

  return Effect.gen(function* () {
    const result = yield* loadIndex(source, Option.none());

    assert.strictEqual(result.type, "overview");
    if (result.type === "overview") {
      const catalog = discoveryCatalog(experienceList);
      const publishedSlugs = (kind: "employment" | "portfolio") =>
        Array.flatMap(catalog.experiences, ({ experience }) => (experience.kind === kind ? [experience.slug] : []));

      assert.deepStrictEqual(result.randomPageHighlights, pageHighlights);
      assert.deepStrictEqual(result.employment, [sampleEmployment]);
      assert.deepStrictEqual(result.portfolio, [sampleProject]);
      assert.deepStrictEqual(
        Array.map(result.employment, ({ slug }) => slug),
        publishedSlugs("employment")
      );
      assert.deepStrictEqual(
        Array.map(result.portfolio, ({ slug }) => slug),
        publishedSlugs("portfolio")
      );
    }
  }).pipe(Effect.provide(ExperiencePublication.layer));
});

it.effect("loadIndex reuses publication only for the same immutable source list", () =>
  Effect.gen(function* () {
    const first = yield* loadIndex(availableSource, Option.none());
    const repeated = yield* loadIndex(availableSource, Option.none());
    const changed = yield* loadIndex({ ...availableSource, experienceList: Effect.succeedSome([sampleProject]) }, Option.none());

    assert.strictEqual(first.type, "overview");
    assert.strictEqual(repeated.type, "overview");
    assert.strictEqual(changed.type, "overview");
    if (first.type === "overview" && repeated.type === "overview" && changed.type === "overview") {
      assert.strictEqual(repeated.employment, first.employment);
      assert.strictEqual(repeated.portfolio, first.portfolio);
      assert.notStrictEqual(changed.portfolio, first.portfolio);
      assert.deepStrictEqual(changed.employment, []);
      assert.deepStrictEqual(changed.portfolio, [sampleProject]);
    }
  }).pipe(Effect.provide(ExperiencePublication.layer))
);

it.effect("loadIndex returns the matching experience when a known slug is provided", () =>
  Effect.gen(function* () {
    const result = yield* loadIndex(availableSource, Option.some(sampleEmployment.slug));

    assert.strictEqual(result.type, "experience");
    if (result.type === "experience") {
      assert.deepStrictEqual(result.experience, sampleEmployment);
    }
  }).pipe(Effect.provide(ExperiencePublication.layer))
);

it.effect("loadIndex rejects unknown and unpublished detail slugs with TanStack notFound", () =>
  Effect.gen(function* () {
    const disallowed = { ...samplePortfolio, slug: "api/rpc/data" };
    const source: PageData = { ...availableSource, experienceList: Effect.succeedSome([sampleEmployment, disallowed]) };

    for (const slug of ["no-such-slug", disallowed.slug]) {
      const exit = yield* Effect.exit(loadIndex(source, Option.some(slug)));

      assert.isTrue(Exit.isFailure(exit), slug);
      if (Exit.isFailure(exit)) {
        const defect = Cause.findDefect(exit.cause);
        assert.isTrue(Result.isSuccess(defect) && isNotFound(defect.success), slug);
      }
    }
  }).pipe(Effect.provide(ExperiencePublication.layer))
);

it.effect("loadEducation and loadContact return their required datasets", () =>
  Effect.gen(function* () {
    const education = yield* loadEducation(availableSource);
    const contact = yield* loadContact(availableSource);

    assert.deepStrictEqual(education, { type: "education", randomPageHighlights: pageHighlights, educationList: sampleEducation });
    assert.deepStrictEqual(contact, { type: "contact", randomPageHighlights: pageHighlights });
  })
);

it.effect("runServerPageLoader resolves a loader against the requested language", () =>
  Effect.gen(function* () {
    const result = yield* runServerPageLoader(new Request("https://www.remiforge.dev/contact"), "en", loadContact).pipe(Effect.provide(availableDataLayer));
    assert.deepStrictEqual(result, { type: "contact", randomPageHighlights: pageHighlights });
  }).pipe(Effect.provide(HtmlUnavailableFallback.layer))
);
