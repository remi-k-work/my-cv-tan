// services, features, and other libraries
import { Option, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { RuntimeAtom } from "@/lib/runtime-client";
import { experienceAtom } from "@/features/modals/state/experience";
import { chunkTextBySentences } from "@/features/typewriter/domain/helpers";
import { INTER_PARAGRAPH_BREATH, MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH, TYPING_BUDGET_MILLIS } from "@/features/typewriter/domain/constants";
import { NOT_STARTED, typewriterSequence } from "@/features/typewriter/domain/stream";

// One global derived atom: the selected Experience builds the whole sequential Manuscript stream, and
// clearing or switching the selection invalidates the node, interrupts the fiber, and replays from the start
export const typewriterAtom = RuntimeAtom.atom(
  (get) => {
    const selected = get(experienceAtom);

    // Replace the previous playback's frame before the fresh stream starts, so a quick reopen or a
    // selection change never renders leftover text from the previous Manuscript
    get.setSelf(AsyncResult.success(NOT_STARTED, { waiting: true }));

    return Option.match(selected, {
      onNone: () => Stream.empty,
      onSome: (experience) =>
        typewriterSequence(chunkTextBySentences(experience.txt, MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH), INTER_PARAGRAPH_BREATH, TYPING_BUDGET_MILLIS),
    });
  },
  { initialValue: NOT_STARTED }
);
