// services, features, and other libraries
import { Data, Match, Option, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";
import { typewriterPlayback } from "@/features/typewriter/domain/stream";

// types
import type { TypewriterPlayback } from "@/features/typewriter/domain/models";

// constants
import { PREVIEW_PLAYBACK } from "@/features/typewriter/domain/constants";

export type TypewriterReplayCommand = Data.TaggedEnum<{
  readonly Publish: { readonly manuscript: string };
  readonly Clear: {};
}>;

export const { Publish, Clear } = Data.taggedEnum<TypewriterReplayCommand>();

// The input carries a per-publish revision so a repeated Publish of the same Manuscript still invalidates
interface TypewriterInput {
  readonly manuscript: Option.Option<string>;
  readonly revision: number;
}

const typewriterInputAtom = Atom.make<TypewriterInput>({ manuscript: Option.none(), revision: 0 });

// One registry-local stream atom: every input change replaces the previous playback with preview before
// starting the fresh stream, which interrupts the old stream fiber and prevents leftover text
const typewriterStreamAtom = Atom.make(
  (get) => {
    const { manuscript } = get(typewriterInputAtom);
    get.setSelf(AsyncResult.success(PREVIEW_PLAYBACK, { waiting: true }));

    return Option.match(manuscript, {
      onNone: () => Stream.empty,
      onSome: (text) => typewriterPlayback(manuscriptParagraphs(text)),
    });
  },
  { initialValue: PREVIEW_PLAYBACK }
);

// Resolved playback: the initial, no-input, and failure fallbacks all render preview
const typewriterPlaybackAtom = Atom.make((get) => AsyncResult.getOrElse(get(typewriterStreamAtom), () => PREVIEW_PLAYBACK));

// The public replay seam: reading yields resolved playback, writing accepts the replay lifecycle commands
export const typewriterReplayAtom = Atom.writable<TypewriterPlayback, TypewriterReplayCommand>(
  (get) => get(typewriterPlaybackAtom),
  (ctx, command) => {
    const input = ctx.get(typewriterInputAtom);
    const revision = input.revision + 1;

    Match.valueTags(command, {
      Publish: ({ manuscript }) => ctx.set(typewriterInputAtom, { manuscript: Option.some(manuscript), revision }),
      Clear: () => ctx.set(typewriterInputAtom, { manuscript: Option.none(), revision }),
    });
  }
);
