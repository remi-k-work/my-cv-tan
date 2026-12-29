// services, features, and other libraries
import { Array, Duration, Effect, Match, Number, Option, Random, Stream, String, pipe } from "effect";
import { planScript } from "./actions";
import { charCount } from "./helpers";

// types
import type { TypewriterFrame, TypewriterOp } from "./models";

// constants
import { DELETING_SPEED, INTER_PARAGRAPH_BREATH, MIN_FRAME_HOLD_MILLIS, TYPING_BUDGET_MILLIS, TYPING_SPEED } from "./constants";
import { NOT_STARTED, Pause } from "./models";

export { NOT_STARTED };
export type { TypewriterFrame };

const FRAME_HOLD_FLOOR = 60;
const EXPECTED_TYPING_HOLD = (FRAME_HOLD_FLOOR + TYPING_SPEED) / 2;
const EXPECTED_DELETING_HOLD = (FRAME_HOLD_FLOOR + DELETING_SPEED) / 2;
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

// Estimates the expected duration of a script at the base human-like timings; the random frame
// holds average their range midpoint while pauses already carry their exact millisecond values
const estimateBaselineMillis = (script: ReadonlyArray<TypewriterOp>) => {
  const state = Array.reduce(script, { visibleChars: 0, total: 0 }, (state, op) =>
    Match.valueTags(op, {
      TypeChars: ({ text }) => {
        const typedChars = charCount(text);
        return {
          visibleChars: state.visibleChars + typedChars,
          total: state.total + typedChars * EXPECTED_TYPING_HOLD,
        };
      },
      DeleteChars: ({ count }) => {
        const removed = removalCount(count, state.visibleChars);
        return {
          visibleChars: state.visibleChars - removed,
          total: state.total + removed * EXPECTED_DELETING_HOLD,
        };
      },
      Pause: ({ millis }) => ({ visibleChars: state.visibleChars, total: state.total + millis }),
    })
  );

  return state.total;
};

// The per-frame hold floor is the budget divided across the script's character workload, clamped
// between the minimum hold and the base typing speed; jitter and word/typo pauses scale with it
const timingScaleFor = (script: ReadonlyArray<TypewriterOp>, budgetMillis: number) => {
  const baseline = estimateBaselineMillis(script);
  if (baseline <= 0) return 1;
  return pipe(budgetMillis / baseline, Number.clamp({ minimum: MIN_TIMING_SCALE, maximum: 1 }));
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

// One sequential performance over all Paragraphs: each Paragraph's stream is concatenated after
// the previous one, and its completion is followed by an unscaled breath that re-emits its text
export const typewriterSequence = (
  paragraphs: ReadonlyArray<string>,
  breathMillis = INTER_PARAGRAPH_BREATH,
  budgetMillis = TYPING_BUDGET_MILLIS
): Stream.Stream<TypewriterFrame> => {
  const [, indexed] = pipe(
    paragraphs,
    Array.mapAccum(0, (index, text) => [index + 1, { index, text }] as const)
  );
  const indexedParagraphs = Array.filter(indexed, ({ text }) => !String.isEmpty(String.trim(text)));

  if (Array.isArrayEmpty(indexedParagraphs)) return Stream.empty;

  const totalChars = Array.reduce(indexedParagraphs, 0, (total, { text }) => total + charCount(text));
  const availableTypingBudget = Math.max(budgetMillis - breathMillis * Array.length(indexedParagraphs), 0);

  return pipe(
    Stream.fromIterable(indexedParagraphs),
    Stream.flatMap(({ index, text }) => {
      const paragraphBudget = totalChars > 0 ? (availableTypingBudget * charCount(text)) / totalChars : 0;
      return Stream.unwrap(
        Effect.map(timedScript(text, paragraphBudget), ({ script, scale }) => {
          const withBreath = Array.append(script, Pause({ millis: breathMillis }));
          return pipe(
            run(withBreath, scale),
            Stream.map((frameText): TypewriterFrame => ({ index, text: frameText }))
          );
        })
      );
    })
  );
};
