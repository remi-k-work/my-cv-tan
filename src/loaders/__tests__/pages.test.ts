// tanstack
import { isNotFound } from "@tanstack/react-router";

// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { Cause, Effect, Exit, Layer, Option, Result } from "effect";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";
import { pageHighlights, sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { clientLoader, loadContact, loadEducation, loadIndex, type PageData } from "../pages";
import { runServerPageLoader } from "../pages.server";

const availableSource: PageData = {
  randomPageHighlights: Effect.succeedSome(pageHighlights),
  experienceList: Effect.succeedSome([sampleEmployment, samplePortfolio]),
  educationList: Effect.succeedSome(sampleEducation),
};

const availableDataLayer = Layer.succeed(Data, {
  randomPageHighlights: () => availableSource.randomPageHighlights,
  experienceList: () => availableSource.experienceList,
  educationList: () => availableSource.educationList,
});

const unavailableDataLayer = Layer.succeed(Data, unavailableData);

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

it.effect("loadIndex returns list payloads when no slug is provided", () =>
  Effect.gen(function* () {
    const result = yield* loadIndex(availableSource, Option.none());

    assert.strictEqual(result.type, "list");
    if (result.type === "list") {
      assert.deepStrictEqual(result.randomPageHighlights, pageHighlights);
      assert.deepStrictEqual(result.experienceList, [sampleEmployment, samplePortfolio]);
    }
  })
);

it.effect("loadIndex returns the matching experience when a known slug is provided", () =>
  Effect.gen(function* () {
    const result = yield* loadIndex(availableSource, Option.some(sampleEmployment.slug));

    assert.strictEqual(result.type, "experience");
    if (result.type === "experience") {
      assert.deepStrictEqual(result.experience, sampleEmployment);
    }
  })
);

it.effect("loadIndex defects with TanStack notFound when a slug is unknown", () =>
  Effect.gen(function* () {
    const exit = yield* Effect.exit(loadIndex(availableSource, Option.some("no-such-slug")));

    assert.isTrue(Exit.isFailure(exit));
    if (Exit.isFailure(exit)) {
      const defect = Cause.findDefect(exit.cause);
      assert.isTrue(Result.isSuccess(defect) && isNotFound(defect.success));
    }
  })
);

it.effect("loadEducation and loadContact return their required datasets", () =>
  Effect.gen(function* () {
    const education = yield* loadEducation(availableSource);
    const contact = yield* loadContact(availableSource);

    assert.deepStrictEqual(education, { randomPageHighlights: pageHighlights, educationList: sampleEducation });
    assert.deepStrictEqual(contact, { randomPageHighlights: pageHighlights });
  })
);

it.effect("runServerPageLoader runs the loader and tracks RequiredDataError for HtmlUnavailableFallback", () =>
  Effect.gen(function* () {
    const request = new Request("https://www.remiforge.dev/contact");
    const unavailable = yield* HtmlUnavailableFallback;

    const ok = yield* runServerPageLoader(request, "en", loadContact).pipe(Effect.provide(availableDataLayer));
    assert.deepStrictEqual(ok, { randomPageHighlights: pageHighlights });

    const failure = yield* Effect.flip(runServerPageLoader(request, "en", loadContact).pipe(Effect.provide(unavailableDataLayer)));
    assert.strictEqual(failure._tag, "RequiredDataError");

    const response = yield* unavailable.apply(request, new Response("error", { headers: { "Content-Type": "text/html" } }));
    assert.strictEqual(response.status, 503);
  }).pipe(Effect.provide(HtmlUnavailableFallback.layer))
);
