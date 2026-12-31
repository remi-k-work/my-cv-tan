// services, features, and other libraries
import { Array, Duration, Effect, Match, Number, Option, Random, Record, Stream, String, pipe } from "effect";
import { manuscriptTypoProbability, planScript } from "./actions";
import { charCount } from "./helpers";

// types
import type { ParagraphSnapshot, ParagraphStatus, TypewriterOp, TypewriterPlayback, TypewriterSnapshot } from "./models";

interface ParagraphUpdate {
  readonly index: number;
  readonly snapshot: ParagraphSnapshot;
}

interface TimedParagraph {
  readonly index: number;
  readonly staggerPosition: number;
  readonly script: ReadonlyArray<TypewriterOp>;
  readonly scale: number;
  readonly finalText: string;
}

// constants
import {
  CARET_LEAD_IN_MILLIS,
  DELETING_SPEED,
  EMPTY_SNAPSHOT,
  MIN_FRAME_HOLD_MILLIS,
  PARAGRAPH_FINISH_HOLD_MILLIS,
  PREVIEW_HOLD_MILLIS,
  TYPING_BUDGET_MILLIS,
  TYPING_SPEED,
  WAVE_STAGGER_MILLIS,
} from "./constants";
import { Pause } from "./models";

const FRAME_HOLD_FLOOR = 60;
const MIN_TIMING_SCALE = MIN_FRAME_HOLD_MILLIS / FRAME_HOLD_FLOOR;

const scaleDuration = (millis: number, scale: number) => Number.max(MIN_FRAME_HOLD_MILLIS, Number.round(millis * scale, 0));
const scalePauseMillis = (millis: number, scale: number) => Number.max(1, Number.round(millis * scale, 0));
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
      const removedChars = removalCount(count, Array.length(visible));
      // Array.range(1, 0) is [1], so this guard keeps an empty text (or a zero request) from
      // emitting a deletion frame for a character that is not there
      if (removedChars <= 0) return Effect.succeed([]);

      return pipe(
        Array.range(1, removedChars),
        Effect.forEach((removed) => randomFrame(Array.join(Array.dropRight(visible, removed), ""), DELETING_SPEED, scale))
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

// Upper-bounds a script's duration at a timing scale using each random frame's maximum rounded
// hold and each pause's scaled millisecond value, so a scaled Paragraph cannot overshoot its budget
const worstCaseScaledMillis = (script: ReadonlyArray<TypewriterOp>, scale: number) => {
  const typingHold = scaleDuration(TYPING_SPEED, scale);
  const deletingHold = scaleDuration(DELETING_SPEED, scale);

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
      Pause: ({ millis }) => ({ visibleChars: state.visibleChars, total: state.total + scalePauseMillis(millis, scale) }),
    })
  );

  return state.total;
};

// The per-frame hold floor is the budget divided across the script's character workload, clamped
// between the minimum hold and the base typing speed; the largest scale whose worst-case duration
// fits the budget keeps base speed for typical Paragraphs while guaranteeing a long one stays inside
const timingScaleFor = (script: ReadonlyArray<TypewriterOp>, budgetMillis: number) => {
  const baseline = worstCaseScaledMillis(script, 1);
  if (baseline <= 0 || baseline <= budgetMillis) return 1;
  if (worstCaseScaledMillis(script, MIN_TIMING_SCALE) > budgetMillis) return MIN_TIMING_SCALE;

  let low = MIN_TIMING_SCALE;
  let high = 1;
  for (let step = 0; step < 40; step++) {
    const mid = (low + high) / 2;
    if (worstCaseScaledMillis(script, mid) <= budgetMillis) low = mid;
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
          Pause: ({ millis }) => Pause({ millis: scalePauseMillis(millis, scale) }),
        })
      );

const paragraphUpdate = (index: number, text: string, status: ParagraphStatus): ParagraphUpdate => ({
  index,
  snapshot: { text, status },
});

// The text a completed Paragraph settles on after all of its typed and deleted characters
const finalTextOf = (script: ReadonlyArray<TypewriterOp>) =>
  Array.reduce(script, "", (text, typewriterOp) =>
    Match.valueTags(typewriterOp, {
      TypeChars: ({ text: typed }) => String.concat(text, typed),
      DeleteChars: ({ count }) => Array.join(Array.dropRight(Array.fromIterable(text), count), ""),
      Pause: () => text,
    })
  );

// The finish hold replaces the planned trailing word pause so every Paragraph settles exactly
// PARAGRAPH_FINISH_HOLD_MILLIS after its last typed character
const withoutTrailingPause = (script: ReadonlyArray<TypewriterOp>) =>
  Option.match(Array.last(script), {
    onNone: () => script,
    onSome: (typewriterOp) =>
      Match.valueTags(typewriterOp, {
        TypeChars: () => script,
        DeleteChars: () => script,
        Pause: () => Array.dropRight(script, 1),
      }),
  });

// One Paragraph in the wave: enters active and empty at its stagger offset, emits each typed frame
// in order, then waits out the unscaled finish hold before completing at its final text
const waveParagraphStream = ({ index, staggerPosition, script, scale, finalText }: TimedParagraph) =>
  Stream.concat(
    Stream.fromEffect(
      Effect.as(
        staggerPosition === 0 ? Effect.void : Effect.sleep(Duration.millis(staggerPosition * WAVE_STAGGER_MILLIS)),
        paragraphUpdate(index, "", "active")
      )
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
  const indexed = Array.map(paragraphs, (text, index) => ({ index, text }));
  const indexedParagraphs = Array.filter(indexed, ({ text }) => !String.isEmpty(String.trim(text)));

  if (Array.isArrayEmpty(indexedParagraphs)) return Stream.empty;

  const staggerSpan = (Array.length(indexedParagraphs) - 1) * WAVE_STAGGER_MILLIS;
  const availableTypingBudget = Number.max(budgetMillis - staggerSpan - PARAGRAPH_FINISH_HOLD_MILLIS, 0);
  const manuscriptText = Array.join(
    Array.map(indexedParagraphs, ({ text }) => text),
    " "
  );
  const typoProbability = manuscriptTypoProbability(manuscriptText);

  return Stream.unwrap(
    Effect.gen(function* () {
      const timedParagraphs = yield* Effect.forEach(indexedParagraphs, ({ index, text }, staggerPosition) =>
        Effect.map(planScript(text, { typoProbability }), (plannedScript) => {
          const script = withoutTrailingPause(plannedScript);
          const scale = timingScaleFor(script, availableTypingBudget);
          return { index, staggerPosition, script: scalePauses(script, scale), scale, finalText: finalTextOf(script) };
        })
      );
      const paragraphStreams = Array.map(timedParagraphs, waveParagraphStream);

      return Stream.mergeAll(paragraphStreams, { concurrency: "unbounded" }).pipe(
        Stream.mapAccum(
          () => EMPTY_SNAPSHOT,
          (snapshot, update): readonly [TypewriterSnapshot, ReadonlyArray<TypewriterSnapshot>] => {
            const updated = Record.set(snapshot, `${update.index}`, update.snapshot);
            return [updated, [updated]];
          }
        )
      );
    })
  );
};

const previewPlayback: TypewriterPlayback = { phase: "preview" };
const blinkingPlayback: TypewriterPlayback = { phase: "blinking" };
const settledPlayback: TypewriterPlayback = { phase: "settled" };

// The full playback sequence: preview hold, caret lead-in, concurrent wave performance, then an
// explicit settled phase so returning to plain Manuscript markup never depends on stream completion
export const typewriterPlayback = (paragraphs: ReadonlyArray<string>, budgetMillis = TYPING_BUDGET_MILLIS): Stream.Stream<TypewriterPlayback> => {
  const typing = typewriterWave(paragraphs, budgetMillis).pipe(Stream.map((snapshot): TypewriterPlayback => ({ phase: "typing", snapshot })));
  const caretLeadIn = Stream.fromEffect(Effect.sleep(Duration.millis(CARET_LEAD_IN_MILLIS))).pipe(Stream.drain);

  return Stream.concat(
    Stream.make(previewPlayback),
    Stream.concat(
      Stream.fromEffect(Effect.as(Effect.sleep(Duration.millis(PREVIEW_HOLD_MILLIS)), blinkingPlayback)),
      Stream.concat(caretLeadIn, Stream.concat(typing, Stream.make(settledPlayback)))
    )
  );
};
