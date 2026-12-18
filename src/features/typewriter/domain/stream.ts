// services, features, and other libraries
import { Array, Duration, Effect, Match, Number, Option, Random, Stream, String, pipe } from "effect";
import { planScript } from "./actions";

// types
import type { TypewriterOp } from "./models";

// constants
import { DELETING_SPEED, TYPING_SPEED } from "./constants";

const randomFrame = (text: string, maxHoldMillis: number) => Effect.map(Random.nextIntBetween(60, maxHoldMillis), (holdMillis) => ({ text, holdMillis }));

// Expands a single script op into the timed frames it produces, starting from the currently visible text
const expandOp = (currText: string, typewriterOp: TypewriterOp) =>
  Match.valueTags(typewriterOp, {
    // Typing emits one frame per character with a human-like hold
    TypeChars: ({ text }) =>
      pipe(
        Array.fromIterable(text),
        Array.scan(currText, String.concat),
        Array.drop(1),
        Effect.forEach((typed) => randomFrame(typed, TYPING_SPEED))
      ),
    // Deleting emits one frame per removed character; split by code point, the same unit typing
    // uses, so an astral character is removed whole rather than leaving a lone surrogate frame
    DeleteChars: ({ count }) => {
      const visible = Array.fromIterable(currText);
      const removalCount = Number.min(count, visible.length);
      // Array.range(1, 0) is [1], so this guard keeps an empty text (or a zero request) from
      // emitting a deletion frame for a character that is not there
      if (removalCount <= 0) return Effect.succeed([]);

      return pipe(
        Array.range(1, removalCount),
        Effect.forEach((removed) => randomFrame(Array.join(Array.take(visible, visible.length - removed), ""), DELETING_SPEED))
      );
    },
    // A pause re-emits the unchanged text after its hold so the pause actually elapses inside the stream
    Pause: ({ millis }) => Effect.succeed([{ text: currText, holdMillis: millis }]),
  });

// Executes a planned script as a stream of progressively visible texts, threading the visible
// text through the ops and sleeping each frame's hold before emitting it
export const run = (script: ReadonlyArray<TypewriterOp>) =>
  Stream.fromIterable(script).pipe(
    Stream.mapAccumEffect(
      () => "",
      (currText, typewriterOp) =>
        Effect.map(
          expandOp(currText, typewriterOp),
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

// Plans the script for the full text, then plays it back as one stream; the single production-facing seam
export const typewriterStream = (fullText: string) => Stream.unwrap(Effect.map(planScript(fullText), run));
