// services, features, and other libraries
import { Option, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { RuntimeAtom } from "@/lib/runtime-client";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";
import { typewriterPlayback } from "@/features/typewriter/domain/stream";

// constants
import { PREVIEW_PLAYBACK } from "@/features/typewriter/domain/constants";

// The explicit Manuscript input published by the mounted Typewriter and cleared on unmount
export const typewriterInputAtom = Atom.make<Option.Option<string>>(Option.none());

// One global derived atom: the explicit Manuscript input builds the full playback stream, and
// clearing or switching the input invalidates the node, interrupts every fiber, and restarts preview
export const typewriterAtom = RuntimeAtom.atom(
  (get) => {
    const manuscript = get(typewriterInputAtom);

    // Replace the previous playback before the fresh stream starts, so a quick reopen or a Manuscript
    // change never renders leftover text or a later phase from the previous performance
    get.setSelf(AsyncResult.success(PREVIEW_PLAYBACK, { waiting: true }));

    return Option.match(manuscript, {
      onNone: () => Stream.empty,
      onSome: (text) => typewriterPlayback(manuscriptParagraphs(text)),
    });
  },
  { initialValue: PREVIEW_PLAYBACK }
);
