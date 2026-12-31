// services, features, and other libraries
import { Option, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { RuntimeAtom } from "@/lib/runtime-client";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";
import { typewriterWave } from "@/features/typewriter/domain/stream";

// constants
import { EMPTY_SNAPSHOT, TYPING_BUDGET_MILLIS } from "@/features/typewriter/domain/constants";

// The explicit Manuscript input published by the mounted Typewriter and cleared on unmount
export const typewriterInputAtom = Atom.make<Option.Option<string>>(Option.none());

// One global derived atom: the explicit Manuscript input builds the concurrent Wave stream, and
// clearing or switching the input invalidates the node, interrupts every Paragraph fiber, and replays
export const typewriterAtom = RuntimeAtom.atom(
  (get) => {
    const manuscript = get(typewriterInputAtom);

    // Replace the previous playback's snapshot before the fresh stream starts, so a quick reopen or
    // a Manuscript change never renders leftover text from the previous performance
    get.setSelf(AsyncResult.success(EMPTY_SNAPSHOT, { waiting: true }));

    return Option.match(manuscript, {
      onNone: () => Stream.empty,
      onSome: (text) => typewriterWave(manuscriptParagraphs(text), TYPING_BUDGET_MILLIS),
    });
  },
  { initialValue: EMPTY_SNAPSHOT }
);
