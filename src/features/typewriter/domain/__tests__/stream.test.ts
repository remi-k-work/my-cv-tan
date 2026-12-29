import { assert, it } from "@effect/vitest";
import { Effect, Fiber, Random, Stream, String } from "effect";
import { TestClock } from "effect/testing";
import { run, typewriterSequence, typewriterStream } from "../stream";
import { DeleteChars, Pause, TypeChars } from "../models";
import type { TypewriterOp } from "../models";
import { INTER_PARAGRAPH_BREATH, NOT_STARTED, TYPING_BUDGET_MILLIS } from "../constants";
import { manuscriptParagraphs } from "../helpers";

const collectTimedFrames = <A>(stream: Stream.Stream<A>) =>
  Effect.gen(function* () {
    const start = yield* TestClock.testClockWith((clock) => clock.currentTimeMillis);
    const fiber = yield* stream.pipe(
      Stream.mapEffect((frame) =>
        Effect.map(
          TestClock.testClockWith((clock) => clock.currentTimeMillis),
          (at) => ({ frame, at })
        )
      ),
      Stream.runCollect,
      Effect.forkChild
    );
    yield* TestClock.adjust("1 hour");
    const timed = yield* Fiber.join(fiber);
    const end = timed.length === 0 ? start : timed[timed.length - 1].at;
    return { timed, start, end };
  });

const collectStream = <A>(stream: Stream.Stream<A>) => Effect.map(collectTimedFrames(stream), ({ timed }) => timed.map(({ frame }) => frame));

const collectTimedDuration = <A>(stream: Stream.Stream<A>) => Effect.map(collectTimedFrames(stream), ({ start, end }) => end - start);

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

it.effect("plays paragraphs sequentially with ordered {index, text} frames and a timed trailing breath", () =>
  Effect.gen(function* () {
    const { timed } = yield* collectTimedFrames(typewriterSequence(["aa bb", "cc dd"], INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS));
    const frames = timed.map(({ frame }) => frame);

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

    const firstParagraphTimed = timed.filter(({ frame }) => frame.index === 0);
    assert.isAtLeast(firstParagraphTimed.length, 2);
    const previousFrame = firstParagraphTimed[firstParagraphTimed.length - 2];
    const breathFrame = firstParagraphTimed[firstParagraphTimed.length - 1];
    assert.strictEqual(previousFrame.frame.text, "aa bb ");
    assert.strictEqual(breathFrame.frame.text, "aa bb ");
    assert.strictEqual(breathFrame.at - previousFrame.at, INTER_PARAGRAPH_BREATH);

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

    const duration = yield* Random.withSeed("budget-seed")(collectTimedDuration(typewriterStream(text, TYPING_BUDGET_MILLIS)));

    assert.isAtLeast(duration, 21_000);
    assert.isAtMost(duration, 29_000);
  })
);

it.effect("keeps sentence-chunked Manuscripts within the same total typing budget", () =>
  Effect.gen(function* () {
    for (const [index, repetitions] of [16, 23].entries()) {
      const manuscript = String.trim(String.repeat("A sentence repeated to fill one paragraph of a longer manuscript. ", repetitions));
      const paragraphs = manuscriptParagraphs(manuscript);
      assert.isAbove(paragraphs.length, 1);

      const duration = yield* Random.withSeed(`sequence-budget-seed-${index}`)(
        collectTimedDuration(typewriterSequence(paragraphs, INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS))
      );

      assert.isAtLeast(duration, 21_000);
      assert.isAtMost(duration, 29_000);
    }
  })
);
