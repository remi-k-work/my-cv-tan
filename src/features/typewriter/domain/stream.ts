// services, features, and other libraries
import { Array, Duration, Effect, Match, Number, Option, Random, Stream, String, pipe } from "effect";
import { planScript } from "./actions";
import { charCount } from "./helpers";

// types
import type { ParagraphSnapshot, ParagraphStatus, TypewriterOp, TypewriterSnapshot } from "./models";

// constants
import {
  DELETING_SPEED,
  EMPTY_SNAPSHOT,
  MIN_FRAME_HOLD_MILLIS,
  PARAGRAPH_FINISH_HOLD_MILLIS,
  TYPING_BUDGET_MILLIS,
  TYPING_SPEED,
  WAVE_STAGGER_MILLIS,
} from "./constants";
import { Pause } from "./models";

const FRAME_HOLD_FLOOR = 60;
const MIN_TIMING_SCALE = MIN_FRAME_HOLD_MILLIS / FRAME_HOLD_FLOOR;

const scaleDuration = (millis: number, scale: number) => Math.max(MIN_FRAME_HOLD_MILLIS, Math.round(millis * scale));

const randomFrame = (text: string, maxHoldMillis: number, scale = 1) =>
  Effect.map(Random.nextIntBetween(scaleDuration(FRAME_HOLD_FLOOR, scale), scaleDuration(maxHoldMillis, scale)), (holdMillis) => ({
    text,
    holdMillis,
  }));

const removalCount = (count: number, visibleChars: number) => Number.min(count, visibleChars);

// Expands a single script op into the timed frames it produces, starting from the currently visible text
const expandOp = (currText: string, typewriterOp: TypewriterOp, scale: number) =>
  Match.valueTags(typewriterOp, {
    // Typing emits one frame per character with a human-like hold
    TypeChars: ({ text }) =>
      pipe(
        Array.fromIterable(text),
        Array.scan(currText, String.concat),
        Array.drop(1),
        Effect.forEach((typed) => randomFrame(typed, TYPING_SPEED, scale))
      ),
    // Deleting emits one frame per removed character; split by code point, the same unit typing
    // uses, so an astral character is removed whole rather than leaving a lone surrogate frame
    DeleteChars: ({ count }) => {
      const visible = Array.fromIterable(currText);
      const removedChars = removalCount(count, visible.length);
      // Array.range(1, 0) is [1], so this guard keeps an empty text (or a zero request) from
      // emitting a deletion frame for a character that is not there
      if (removedChars <= 0) return Effect.succeed([]);

      return pipe(
        Array.range(1, removedChars),
        Effect.forEach((removed) => randomFrame(Array.join(Array.take(visible, visible.length - removed), ""), DELETING_SPEED, scale))
      );
    },
    // A pause re-emits the unchanged text after its hold so the pause actually elapses inside the stream
    Pause: ({ millis }) => Effect.succeed([{ text: currText, holdMillis: millis }]),
  });

// Executes a planned script as a stream of progressively visible texts, threading the visible
// text through the ops and sleeping each frame's hold before emitting it
export const run = (script: ReadonlyArray<TypewriterOp>, scale = 1) =>
  Stream.fromIterable(script).pipe(
    Stream.mapAccumEffect(
      () => "",
      (currText, typewriterOp) =>
        Effect.map(
          expandOp(currText, typewriterOp, scale),
          (frames) =>
            [
              pipe(
                Array.last(frames),
                Option.map(({ text }) => text),
                Option.getOrElse(() => currText)
              ),
              frames,
            ] as const
        )
    ),
    Stream.mapEffect((frame) => Effect.as(Effect.sleep(Duration.millis(frame.holdMillis)), frame.text))
  );

// Estimates the expected duration of a script at a timing scale; each random frame hold averages
// its rounded range while pauses carry their scaled millisecond values
const estimateScaledMillis = (script: ReadonlyArray<TypewriterOp>, scale: number) => {
  const typingHold = (scaleDuration(FRAME_HOLD_FLOOR, scale) + scaleDuration(TYPING_SPEED, scale)) / 2;
  const deletingHold = (scaleDuration(FRAME_HOLD_FLOOR, scale) + scaleDuration(DELETING_SPEED, scale)) / 2;

  const state = Array.reduce(script, { visibleChars: 0, total: 0 }, (state, op) =>
    Match.valueTags(op, {
      TypeChars: ({ text }) => {
        const typedChars = charCount(text);
        return {
          visibleChars: state.visibleChars + typedChars,
          total: state.total + typedChars * typingHold,
        };
      },
      DeleteChars: ({ count }) => {
        const removed = removalCount(count, state.visibleChars);
        return {
          visibleChars: state.visibleChars - removed,
          total: state.total + removed * deletingHold,
        };
      },
      Pause: ({ millis }) => ({ visibleChars: state.visibleChars, total: state.total + Math.max(1, Math.round(millis * scale)) }),
    })
  );

  return state.total;
};

// The per-frame hold floor is the budget divided across the script's character workload, clamped
// between the minimum hold and the base typing speed; the largest scale that fits accounts for the
// rounded scaled frame holds so a long paragraph does not overshoot the available budget
const timingScaleFor = (script: ReadonlyArray<TypewriterOp>, budgetMillis: number) => {
  const baseline = estimateScaledMillis(script, 1);
  if (baseline <= 0 || baseline <= budgetMillis) return 1;
  if (estimateScaledMillis(script, MIN_TIMING_SCALE) > budgetMillis) return MIN_TIMING_SCALE;

  let low = MIN_TIMING_SCALE;
  let high = 1;
  for (let step = 0; step < 40; step++) {
    const mid = (low + high) / 2;
    if (estimateScaledMillis(script, mid) <= budgetMillis) low = mid;
    else high = mid;
  }
  return low;
};

const scalePauses = (script: ReadonlyArray<TypewriterOp>, scale: number): ReadonlyArray<TypewriterOp> =>
  scale === 1
    ? script
    : Array.map(script, (op): TypewriterOp =>
        Match.valueTags(op, {
          TypeChars: () => op,
          DeleteChars: () => op,
          Pause: ({ millis }) => Pause({ millis: Math.max(1, Math.round(millis * scale)) }),
        })
      );

// Plans one paragraph's script and scales its timing to the paragraph's share of the budget
const timedScript = (fullText: string, budgetMillis: number) =>
  Effect.map(planScript(fullText), (script) => {
    const scale = timingScaleFor(script, budgetMillis);
    return { script: scalePauses(script, scale), scale };
  });

// Plans the script for the full text, then plays it back as one stream; the single production-facing seam
export const typewriterStream = (fullText: string, budgetMillis = TYPING_BUDGET_MILLIS) =>
  Stream.unwrap(Effect.map(timedScript(fullText, budgetMillis), ({ script, scale }) => run(script, scale)));

interface ParagraphUpdate {
  readonly index: number;
  readonly snapshot: ParagraphSnapshot;
}

interface TimedParagraph {
  readonly index: number;
  readonly position: number;
  readonly script: ReadonlyArray<TypewriterOp>;
  readonly scale: number;
  readonly finalText: string;
}

const paragraphUpdate = (index: number, text: string, status: ParagraphStatus): ParagraphUpdate => ({
  index,
  snapshot: { text, status },
});

// The text a completed Paragraph settles on after all of its typed and deleted characters
const finalTextOf = (script: ReadonlyArray<TypewriterOp>) =>
  Array.reduce(script, "", (text, typewriterOp) =>
    Match.valueTags(typewriterOp, {
      TypeChars: ({ text: typed }) => `${text}${typed}`,
      DeleteChars: ({ count }) => {
        const visible = Array.fromIterable(text);
        const removed = removalCount(count, visible.length);
        return Array.join(Array.take(visible, visible.length - removed), "");
      },
      Pause: () => text,
    })
  );

// The finish hold replaces the planned trailing word pause so every Paragraph settles exactly
// PARAGRAPH_FINISH_HOLD_MILLIS after its last typed character
const withoutTrailingPause = (script: ReadonlyArray<TypewriterOp>) => {
  const last = Array.last(script);
  return Option.isSome(last) && last.value._tag === "Pause" ? Array.dropRight(script, 1) : script;
};

// One Paragraph in the wave: enters active and empty at its stagger offset, emits each typed frame
// in order, then waits out the unscaled finish hold before completing at its final text
const waveParagraphStream = ({ index, position, script, scale, finalText }: TimedParagraph) =>
  Stream.concat(
    Stream.fromEffect(
      Effect.as(position === 0 ? Effect.void : Effect.sleep(Duration.millis(position * WAVE_STAGGER_MILLIS)), paragraphUpdate(index, "", "active"))
    ),
    Stream.concat(
      // Pause frames re-emit the same text after their wait; only actual text changes are snapshots
      run(script, scale).pipe(
        Stream.mapAccum(
          () => "",
          (previous, text): readonly [string, ReadonlyArray<ParagraphUpdate>] => [text, text === previous ? [] : [paragraphUpdate(index, text, "active")]]
        )
      ),
      Stream.fromEffect(Effect.as(Effect.sleep(Duration.millis(PARAGRAPH_FINISH_HOLD_MILLIS)), paragraphUpdate(index, finalText, "completed")))
    )
  );

// One Wave-only performance over all non-empty Paragraphs: every Paragraph runs concurrently from
// its stagger offset against the shared typing budget, emitting cumulative per-Paragraph snapshots
export const typewriterWave = (paragraphs: ReadonlyArray<string>, budgetMillis = TYPING_BUDGET_MILLIS): Stream.Stream<TypewriterSnapshot> => {
  const [, indexed] = pipe(
    paragraphs,
    Array.mapAccum(0, (index, text) => [index + 1, { index, text }] as const)
  );
  const indexedParagraphs = Array.filter(indexed, ({ text }) => !String.isEmpty(String.trim(text)));

  if (Array.isArrayEmpty(indexedParagraphs)) return Stream.empty;

  const staggerSpan = (Array.length(indexedParagraphs) - 1) * WAVE_STAGGER_MILLIS;
  const availableTypingBudget = Math.max(budgetMillis - staggerSpan - PARAGRAPH_FINISH_HOLD_MILLIS, 0);

  return Stream.unwrap(
    Effect.gen(function* () {
      const timedParagraphs = yield* Effect.forEach(indexedParagraphs, ({ index, text }, position) =>
        Effect.map(planScript(text), (plannedScript) => {
          const script = withoutTrailingPause(plannedScript);
          const scale = timingScaleFor(script, availableTypingBudget);
          return { index, position, script: scalePauses(script, scale), scale, finalText: finalTextOf(script) };
        })
      );
      const paragraphStreams = Array.map(timedParagraphs, waveParagraphStream);

      return Stream.mergeAll(paragraphStreams, { concurrency: "unbounded" }).pipe(
        Stream.mapAccum(
          () => EMPTY_SNAPSHOT,
          (snapshot, update): readonly [TypewriterSnapshot, ReadonlyArray<TypewriterSnapshot>] => {
            const updated: TypewriterSnapshot = { ...snapshot, [update.index]: update.snapshot };
            return [updated, [updated]];
          }
        )
      );
    })
  );
};
