import { assert, it } from "@effect/vitest";
import { Effect, Fiber, Random, Stream, String } from "effect";
import { TestClock } from "effect/testing";
import { NOT_STARTED, run, typewriterSequence, typewriterStream } from "../stream";
import { DeleteChars, Pause, TypeChars } from "../models";
import type { TypewriterOp } from "../models";
import { INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS } from "../constants";

const collectStream = <A>(stream: Stream.Stream<A>) =>
  Effect.gen(function* () {
    const fiber = yield* Stream.runCollect(stream).pipe(Effect.forkChild);
    yield* TestClock.adjust("1 hour");
    return yield* Fiber.join(fiber);
  });

const collectTimedDurations = <A>(stream: Stream.Stream<A>) =>
  Effect.gen(function* () {
    const start = yield* TestClock.testClockWith((clock) => clock.currentTimeMillis);
    const fiber = yield* stream.pipe(
      Stream.mapEffect(() => TestClock.testClockWith((clock) => clock.currentTimeMillis)),
      Stream.runCollect,
      Effect.forkChild
    );
    yield* TestClock.adjust("1 hour");
    const timestamps = yield* Fiber.join(fiber);
    return timestamps.length === 0 ? 0 : timestamps[timestamps.length - 1] - start;
  });

const collectFrames = (script: ReadonlyArray<TypewriterOp>) => collectStream(run(script));

it.effect("emits one frame per character, then holds the pause", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([TypeChars({ text: "hi " }), Pause({ millis: 50 })]);

    assert.deepStrictEqual(frames, ["h", "hi", "hi ", "hi "]);
  })
);

it.effect("deletes characters frame by frame", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([TypeChars({ text: "hix " }), DeleteChars({ count: 4 }), TypeChars({ text: "hi " })]);

    assert.deepStrictEqual(frames, ["h", "hi", "hix", "hix ", "hix", "hi", "h", "", "h", "hi", "hi "]);
  })
);

it.effect("emits no deletion frames when the visible text is already empty", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([DeleteChars({ count: 4 })]);

    assert.deepStrictEqual(frames, []);
  })
);

it.effect("deletes astral characters whole instead of leaving lone surrogates", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([TypeChars({ text: "a😀 " }), DeleteChars({ count: 3 })]);

    assert.deepStrictEqual(frames, ["a", "a😀", "a😀 ", "a😀", "a", ""]);
  })
);

it.effect("always finishes on the full text plus its trailing word space", () =>
  Effect.gen(function* () {
    const frames = yield* collectStream(typewriterStream("hello world"));

    assert.isAbove(frames.length, 0);
    assert.strictEqual(frames[frames.length - 1], "hello world ");
  })
);

it("defines the sentinel as nothing typed at index -1", () => {
  assert.deepStrictEqual(NOT_STARTED, { index: -1, text: "" });
});

it.effect("plays paragraphs sequentially with ordered {index, text} frames and a trailing breath", () =>
  Effect.gen(function* () {
    const frames = yield* collectStream(typewriterSequence(["aa bb", "cc dd"], INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS));

    assert.isAbove(frames.length, 0);
    for (const frame of frames) {
      assert.deepStrictEqual(Object.keys(frame).sort(), ["index", "text"]);
      assert.isAtLeast(frame.index, 0);
      assert.isAtMost(frame.index, 1);
    }

    const indices = frames.map(({ index }) => index);
    assert.deepStrictEqual(
      indices,
      [...indices].sort((a, b) => a - b)
    );
    assert.include(indices, 0);
    assert.include(indices, 1);

    const lastFirstParagraph = indices.lastIndexOf(0);
    const firstSecondParagraph = indices.indexOf(1);
    assert.isBelow(lastFirstParagraph, firstSecondParagraph);

    const firstParagraphFrames = frames.filter(({ index }) => index === 0);
    assert.strictEqual(firstParagraphFrames.at(-1)?.text, "aa bb ");
    assert.strictEqual(firstParagraphFrames.at(-2)?.text, "aa bb ");

    assert.deepStrictEqual(frames.at(-1), { index: 1, text: "cc dd " });
  })
);

it.effect("emits no frames for empty or whitespace-only paragraphs", () =>
  Effect.gen(function* () {
    assert.deepStrictEqual(yield* collectStream(typewriterSequence([], INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS)), []);
    assert.deepStrictEqual(yield* collectStream(typewriterSequence(["", "   "], INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS)), []);
  })
);

it.effect("keeps a representative Manuscript length within the typing budget", () =>
  Effect.gen(function* () {
    const text = String.trim(String.repeat("This sentence is repeated to fill a budgeted manuscript. ", 20));

    const duration = yield* Random.withSeed("budget-seed")(collectTimedDurations(typewriterStream(text, TYPING_BUDGET_MILLIS)));

    assert.isAtLeast(duration, 21_000);
    assert.isAtMost(duration, 29_000);
  })
);

it.effect("keeps a multi-paragraph sequence within the same total typing budget", () =>
  Effect.gen(function* () {
    const paragraph = String.trim(String.repeat("A sentence repeated to fill one paragraph of the manuscript. ", 10));
    const sequence = typewriterSequence([paragraph, paragraph], INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS);

    const duration = yield* Random.withSeed("sequence-budget-seed")(collectTimedDurations(sequence));

    assert.isAtLeast(duration, 21_000);
    assert.isAtMost(duration, 29_000);
  })
);
