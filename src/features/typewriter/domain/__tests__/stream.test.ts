import { assert, it } from "@effect/vitest";
import { Array, Effect, Fiber, Number, Option, Random, Record, Stream, String } from "effect";
import { TestClock } from "effect/testing";
import { run, typewriterPlayback, typewriterWave } from "../stream";
import { DeleteChars, Pause, TypeChars } from "../models";
import type { TypewriterOp, TypewriterPlayback, TypewriterSnapshot } from "../models";
import {
  CARET_LEAD_IN_MILLIS,
  EMPTY_SNAPSHOT,
  PARAGRAPH_FINISH_HOLD_MILLIS,
  PREVIEW_HOLD_MILLIS,
  TYPING_BUDGET_MILLIS,
  WAVE_STAGGER_MILLIS,
} from "../constants";
import { charCount, manuscriptParagraphs } from "../helpers";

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
    // Concurrent streams register their sleeps across several scheduler hops, so advance the
    // TestClock to each pending deadline only after the fibers have settled on their next wait
    let turn = 0;
    while (turn < 10_000 && Option.isNone(Option.fromNullishOr(fiber.pollUnsafe()))) {
      turn += 1;
      yield* Effect.yieldNow;
      const state = yield* TestClock.testClockWith((clock) => Effect.sync(() => clock.stateUnsafe()));
      const nextDeadline = Option.map(Array.head(state.sleeps), ([timestamp]) => timestamp);
      yield* Option.match(nextDeadline, {
        onNone: () => Effect.void,
        onSome: (next) => TestClock.setTime(Number.max(next, state.timestamp)),
      });
    }
    const timed = yield* Fiber.join(fiber);
    const end = Option.match(Array.last(timed), {
      onNone: () => start,
      onSome: ({ at }) => at,
    });
    return { timed, start, end };
  });

const collectStream = <A>(stream: Stream.Stream<A>) => Effect.map(collectTimedFrames(stream), ({ timed }) => Array.map(timed, ({ frame }) => frame));

const collectTimedDuration = <A>(stream: Stream.Stream<A>) => Effect.map(collectTimedFrames(stream), ({ start, end }) => end - start);

const collectFrames = (script: ReadonlyArray<TypewriterOp>) => collectStream(run(script));

const collectWave = (paragraphs: ReadonlyArray<string>, budgetMillis = TYPING_BUDGET_MILLIS) => collectTimedFrames(typewriterWave(paragraphs, budgetMillis));

const collectPlayback = (paragraphs: ReadonlyArray<string>, budgetMillis = TYPING_BUDGET_MILLIS) =>
  collectTimedFrames(typewriterPlayback(paragraphs, budgetMillis));

const firstPlaybackAt = (timed: ReadonlyArray<{ frame: TypewriterPlayback; at: number }>, phase: TypewriterPlayback["phase"]) =>
  Option.getOrThrow(Array.findFirst(timed, ({ frame }) => frame.phase === phase));

const entryFor = (snapshot: TypewriterSnapshot, index: number) => Record.get(snapshot, `${index}`);

const statusFor = (snapshot: TypewriterSnapshot, index: number) => Option.map(entryFor(snapshot, index), ({ status }) => status);

const updatesFor = (timed: ReadonlyArray<{ frame: TypewriterSnapshot; at: number }>, index: number) => {
  let previous = "";
  return Array.filter(timed, ({ frame }) => {
    const current = Option.match(entryFor(frame, index), {
      onNone: () => "",
      onSome: (entry) => String.concat(String.concat(entry.status, ":"), entry.text),
    });
    if (current === previous) return false;
    previous = current;
    return true;
  });
};

const entryAt = (updates: ReadonlyArray<{ frame: TypewriterSnapshot; at: number }>, step: number, index: number) =>
  Option.getOrThrow(entryFor(Option.getOrThrow(Array.get(updates, step)).frame, index));

// Each whole-word correction shows up as one contiguous run of shrinking active text before the correct word retypes
const correctionCountFor = (timed: ReadonlyArray<{ frame: TypewriterSnapshot; at: number }>, index: number) => {
  const updates = updatesFor(timed, index);
  const counted = Array.reduce(updates, { corrections: 0, previousWasDeleting: false }, (state, _, step) => {
    if (step === 0) return state;

    const previous = entryAt(updates, step - 1, index);
    const current = entryAt(updates, step, index);
    const deleting = current.status === "active" && previous.status === "active" && charCount(current.text) < charCount(previous.text);
    return {
      corrections: state.corrections + (deleting && !state.previousWasDeleting ? 1 : 0),
      previousWasDeleting: deleting,
    };
  });

  return counted.corrections;
};

it.effect("plays preview, blinking, typing, and settled in order with the opening durations", () =>
  Effect.gen(function* () {
    const { timed, start } = yield* collectPlayback(["hi"]);
    const phaseOrder = Array.reduce(timed, [] as ReadonlyArray<TypewriterPlayback["phase"]>, (phases, { frame }) =>
      Option.exists(Array.last(phases), (phase) => phase === frame.phase) ? phases : Array.append(phases, frame.phase)
    );

    assert.deepStrictEqual(phaseOrder, ["preview", "blinking", "typing", "settled"]);
    assert.strictEqual(firstPlaybackAt(timed, "preview").at - start, 0);
    assert.strictEqual(firstPlaybackAt(timed, "blinking").at - start, PREVIEW_HOLD_MILLIS);
    assert.strictEqual(firstPlaybackAt(timed, "typing").at - start, PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS);
  })
);

it.effect("starts typing with the first Paragraph active and empty", () =>
  Effect.gen(function* () {
    const { timed } = yield* collectPlayback(["hi"]);
    const firstTyping = firstPlaybackAt(timed, "typing");

    assert.deepStrictEqual(firstTyping.frame, {
      phase: "typing",
      snapshot: { "0": { text: "", status: "active" } },
    });
  })
);

it.effect("emits an explicit settled phase after the wave completes every Paragraph", () =>
  Effect.gen(function* () {
    const { timed } = yield* collectPlayback(["hi", "there"]);
    const last = Option.getOrThrow(Array.last(timed));
    const typing = Array.filter(timed, ({ frame }) => frame.phase === "typing");
    const lastTyping = Option.getOrThrow(Array.last(typing));

    assert.strictEqual(last.frame.phase, "settled");
    assert.strictEqual(lastTyping.at, last.at);
    assert.strictEqual(lastTyping.frame.phase, "typing");
    if (lastTyping.frame.phase !== "typing") return;
    assert.deepStrictEqual(Option.getOrThrow(entryFor(lastTyping.frame.snapshot, 0)), { text: "hi ", status: "completed" });
    assert.deepStrictEqual(Option.getOrThrow(entryFor(lastTyping.frame.snapshot, 1)), { text: "there ", status: "completed" });
  })
);

it.effect("settles cleanly without typing for an empty or whitespace-only manuscript", () =>
  Effect.gen(function* () {
    for (const manuscript of ["", "   \t\n "]) {
      const { timed, start } = yield* collectPlayback(manuscriptParagraphs(manuscript));

      assert.deepStrictEqual(
        Array.map(timed, ({ frame }) => frame.phase),
        ["preview", "blinking", "settled"]
      );
      assert.strictEqual(firstPlaybackAt(timed, "preview").at - start, 0);
      assert.strictEqual(firstPlaybackAt(timed, "blinking").at - start, PREVIEW_HOLD_MILLIS);
      assert.strictEqual(firstPlaybackAt(timed, "settled").at - start, PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS);
    }
  })
);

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

it("defines the sentinel as an empty all-pending snapshot", () => {
  assert.deepStrictEqual(EMPTY_SNAPSHOT, {});
  assert.deepStrictEqual(Record.keys(EMPTY_SNAPSHOT), []);
});

it.effect("starts every non-empty paragraph at its stagger offset and completes it in its original index slot", () =>
  Effect.gen(function* () {
    const { timed, start } = yield* collectWave(["aa bb", "cc dd"]);

    assert.isAbove(Array.length(timed), 0);
    Array.forEach(timed, ({ frame }) => {
      Array.forEach(Record.keys(frame), (key) => {
        assert.isTrue(key === "0" || key === "1", `unexpected paragraph index: ${key}`);
      });
    });

    const firstFor = (index: number) => Option.getOrThrow(Array.findFirst(timed, ({ frame }) => Option.isSome(entryFor(frame, index))));
    const firstZero = firstFor(0);
    const firstOne = firstFor(1);
    assert.deepStrictEqual(Option.getOrThrow(entryFor(firstZero.frame, 0)), { text: "", status: "active" });
    assert.deepStrictEqual(Option.getOrThrow(entryFor(firstOne.frame, 1)), { text: "", status: "active" });
    assert.strictEqual(firstZero.at - start, 0);
    assert.strictEqual(firstOne.at - start, WAVE_STAGGER_MILLIS);

    const last = Option.getOrThrow(Array.last(timed)).frame;
    assert.deepStrictEqual(Option.getOrThrow(entryFor(last, 0)), { text: "aa bb ", status: "completed" });
    assert.deepStrictEqual(Option.getOrThrow(entryFor(last, 1)), { text: "cc dd ", status: "completed" });
  })
);

it.effect("emits each paragraph's progression in order from active empty to completed full text", () =>
  Effect.gen(function* () {
    const paragraphs = ["aa bb", "cc dd"];
    const { timed } = yield* collectWave(paragraphs);

    Array.forEach(paragraphs, (paragraph, index) => {
      const updates = updatesFor(timed, index);
      assert.isAbove(Array.length(updates), 2);
      assert.deepStrictEqual(Option.getOrThrow(entryFor(Option.getOrThrow(Array.get(updates, 0)).frame, index)), {
        text: "",
        status: "active",
      });
      assert.deepStrictEqual(Option.getOrThrow(entryFor(Option.getOrThrow(Array.last(updates)).frame, index)), {
        text: `${paragraph} `,
        status: "completed",
      });

      for (let step = 1; step < Array.length(updates); step++) {
        const previous = Option.getOrThrow(Array.get(updates, step - 1));
        const current = Option.getOrThrow(Array.get(updates, step));
        const previousEntry = Option.getOrThrow(entryFor(previous.frame, index));
        const currentEntry = Option.getOrThrow(entryFor(current.frame, index));
        assert.isAtLeast(current.at, previous.at);
        assert.strictEqual(previousEntry.status, "active");
        if (currentEntry.status === "active") {
          assert.notStrictEqual(currentEntry.text, previousEntry.text);
        } else {
          assert.strictEqual(currentEntry.status, "completed");
        }
      }
    });
  })
);

it.effect("runs later paragraphs concurrently without waiting for earlier ones to finish", () =>
  Effect.gen(function* () {
    const longParagraph = String.trim(String.repeat("word ", 40));
    const { timed, start } = yield* collectWave([longParagraph, "hi"]);

    const completedAt = (index: number) =>
      Option.map(
        Array.findFirst(timed, ({ frame }) => Option.exists(statusFor(frame, index), (status) => status === "completed")),
        ({ at }) => at
      );
    const firstOne = Option.getOrThrow(Array.findFirst(timed, ({ frame }) => Option.isSome(entryFor(frame, 1))));

    assert.strictEqual(firstOne.at - start, WAVE_STAGGER_MILLIS);
    assert.isBelow(Option.getOrThrow(completedAt(1)), Option.getOrThrow(completedAt(0)));
  })
);

it.effect("holds each paragraph active at full text for the finish hold before completing it", () =>
  Effect.gen(function* () {
    const paragraphs = ["aa bb", "cc dd ee"];
    const { timed } = yield* collectWave(paragraphs);

    Array.forEach(paragraphs, (paragraph, index) => {
      const updates = updatesFor(timed, index);
      const completedIndex = Option.getOrThrow(
        Array.findFirstIndex(updates, ({ frame }) => Option.exists(statusFor(frame, index), (status) => status === "completed"))
      );
      assert.isAbove(completedIndex, 0);

      const completed = Option.getOrThrow(Array.get(updates, completedIndex));
      const previous = Option.getOrThrow(Array.get(updates, completedIndex - 1));
      assert.deepStrictEqual(Option.getOrThrow(entryFor(previous.frame, index)), { text: `${paragraph} `, status: "active" });
      assert.deepStrictEqual(Option.getOrThrow(entryFor(completed.frame, index)), { text: `${paragraph} `, status: "completed" });
      assert.strictEqual(completed.at - previous.at, PARAGRAPH_FINISH_HOLD_MILLIS);

      Array.forEach(Array.take(updates, completedIndex), ({ frame }) => {
        assert.strictEqual(Option.getOrThrow(statusFor(frame, index)), "active");
      });
      Array.forEach(Array.drop(updates, completedIndex), ({ frame }) => {
        assert.strictEqual(Option.getOrThrow(statusFor(frame, index)), "completed");
      });
    });
  })
);

it.effect("skips empty paragraphs while keeping original indices and stagger positions", () =>
  Effect.gen(function* () {
    const { timed, start } = yield* collectWave(["", "aa bb", "   ", "cc dd"]);

    Array.forEach(timed, ({ frame }) => {
      assert.isTrue(Option.isNone(entryFor(frame, 0)));
      assert.isTrue(Option.isNone(entryFor(frame, 2)));
    });

    const firstOne = Option.getOrThrow(Array.findFirst(timed, ({ frame }) => Option.isSome(entryFor(frame, 1))));
    const firstThree = Option.getOrThrow(Array.findFirst(timed, ({ frame }) => Option.isSome(entryFor(frame, 3))));
    assert.strictEqual(firstOne.at - start, 0);
    assert.strictEqual(firstThree.at - start, WAVE_STAGGER_MILLIS);

    const last = Option.getOrThrow(Array.last(timed)).frame;
    assert.deepStrictEqual(Option.getOrThrow(entryFor(last, 1)), { text: "aa bb ", status: "completed" });
    assert.deepStrictEqual(Option.getOrThrow(entryFor(last, 3)), { text: "cc dd ", status: "completed" });
  })
);

it.effect("emits no snapshots for an empty or whitespace-only manuscript", () =>
  Effect.gen(function* () {
    assert.deepStrictEqual(yield* collectStream(typewriterWave([])), []);
    assert.deepStrictEqual(yield* collectStream(typewriterWave(["", "   "])), []);
  })
);

it.effect("keeps a long paragraph within the shared typing budget including stagger and finish hold", () =>
  Effect.gen(function* () {
    const paragraphs = [
      String.trim(String.repeat("This sentence is repeated to fill a budgeted manuscript. ", 20)),
      String.trim(String.repeat("Another paragraph is repeated to fill a longer manuscript. ", 12)),
      String.trim(String.repeat("A third paragraph keeps typing alongside the others. ", 8)),
    ];

    const duration = yield* Random.withSeed("wave-budget-seed")(collectTimedDuration(typewriterWave(paragraphs, TYPING_BUDGET_MILLIS)));

    assert.isAtMost(duration, TYPING_BUDGET_MILLIS);
  })
);

it.effect("keeps sentence-chunked manuscripts within the shared typing budget", () =>
  Effect.gen(function* () {
    for (const [index, repetitions] of [
      [0, 16],
      [1, 23],
    ]) {
      const manuscript = String.trim(String.repeat("A sentence repeated to fill one paragraph of a longer manuscript. ", repetitions));
      const paragraphs = manuscriptParagraphs(manuscript);
      assert.isAbove(Array.length(paragraphs), 1);

      const duration = yield* Random.withSeed(`wave-chunked-budget-seed-${index}`)(collectTimedDuration(typewriterWave(paragraphs, TYPING_BUDGET_MILLIS)));

      assert.isAtMost(duration, TYPING_BUDGET_MILLIS);
    }
  })
);

it.effect(
  "shares the manuscript-level typo probability across paragraphs of varied length",
  () =>
    Effect.gen(function* () {
      const paragraphs = [
        String.trim(String.repeat("A short sentence sets the opening. ", 1)),
        String.trim(String.repeat("A medium paragraph keeps typing alongside the rest of the prose. ", 4)),
        String.trim(String.repeat("An unusually long paragraph would previously have capped its own typo rate. ", 16)),
        String.trim(String.repeat("Another medium paragraph rounds out the varied manuscript lengths. ", 4)),
        String.trim(String.repeat("A final short sentence closes the manuscript. ", 2)),
      ];

      const counts = yield* Effect.forEach(Array.range(0, 7), (seedIndex) =>
        Effect.map(collectWave(paragraphs).pipe(Random.withSeed(`wave-typo-fairness-${seedIndex}`)), ({ timed }) =>
          Array.reduce(paragraphs, 0, (total, _, index) => total + correctionCountFor(timed, index))
        )
      );
      const average = Array.reduce(counts, 0, (sum, count) => sum + count) / Array.length(counts);

      assert.isAtLeast(average, 5);
      assert.isAtMost(average, 8);
    }),
  15_000
);
