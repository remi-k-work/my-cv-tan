import { assert, it } from "@effect/vitest";
import { Effect, Fiber, Stream } from "effect";
import { TestClock } from "effect/testing";
import { run, typewriterStream } from "../stream";
import { DeleteChars, Pause, TypeChars } from "../models";
import type { TypewriterOp } from "../models";

const collectStream = (stream: Stream.Stream<string>) =>
  Effect.gen(function* () {
    const fiber = yield* Stream.runCollect(stream).pipe(Effect.forkChild);
    yield* TestClock.adjust("1 hour");
    return yield* Fiber.join(fiber);
  });

const collectFrames = (script: ReadonlyArray<TypewriterOp>) => collectStream(run(script));

it.effect("emits one frame per character, then holds the pause", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([TypeChars({ text: "hi " }), Pause({ millis: 50 })]);

    assert.deepStrictEqual(Array.from(frames), ["h", "hi", "hi ", "hi "]);
  })
);

it.effect("deletes characters frame by frame", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([TypeChars({ text: "hix " }), DeleteChars({ count: 4 }), TypeChars({ text: "hi " })]);

    assert.deepStrictEqual(Array.from(frames), ["h", "hi", "hix", "hix ", "hix", "hi", "h", "", "h", "hi", "hi "]);
  })
);

it.effect("emits no deletion frames when the visible text is already empty", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([DeleteChars({ count: 4 })]);

    assert.deepStrictEqual(Array.from(frames), []);
  })
);

it.effect("deletes astral characters whole instead of leaving lone surrogates", () =>
  Effect.gen(function* () {
    const frames = yield* collectFrames([TypeChars({ text: "a😀 " }), DeleteChars({ count: 3 })]);

    assert.deepStrictEqual(Array.from(frames), ["a", "a😀", "a😀 ", "a😀", "a", ""]);
  })
);

it.effect("always finishes on the full text plus its trailing word space", () =>
  Effect.gen(function* () {
    const frames = Array.from(yield* collectStream(typewriterStream("hello world")));

    assert.isAbove(frames.length, 0);
    assert.strictEqual(frames[frames.length - 1], "hello world ");
  })
);
