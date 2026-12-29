// services, features, and other libraries
import { Option, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { RuntimeAtom } from "@/lib/runtime-client";
import { experienceAtom } from "@/features/modals/state/experience";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";
import { typewriterWave } from "@/features/typewriter/domain/stream";

// constants
import { EMPTY_SNAPSHOT, TYPING_BUDGET_MILLIS } from "@/features/typewriter/domain/constants";

// One global derived atom: the selected Experience builds the concurrent Wave stream, and clearing
// or switching the selection invalidates the node, interrupts every Paragraph fiber, and replays
export const typewriterAtom = RuntimeAtom.atom(
  (get) => {
    const selected = get(experienceAtom);

    // Replace the previous playback's snapshot before the fresh stream starts, so a quick reopen or
    // a selection change never renders leftover text from the previous Manuscript
    get.setSelf(AsyncResult.success(EMPTY_SNAPSHOT, { waiting: true }));

    return Option.match(selected, {
      onNone: () => Stream.empty,
      onSome: (experience) => typewriterWave(manuscriptParagraphs(experience.txt), TYPING_BUDGET_MILLIS),
    });
  },
  { initialValue: EMPTY_SNAPSHOT }
);
