// services, features, and other libraries
import { Atom } from "effect/reactivity";
import { RuntimeAtom } from "@/lib/runtime-client";
import { typewriterStream } from "@/features/typewriter/domain/stream";

// Builds a per-text animation atom from the typewriter stream; the family memoizes one atom per text, so each typewriter animates independently
export const typewriterAtom = Atom.family((fullText: string) => RuntimeAtom.atom(typewriterStream(fullText), { initialValue: fullText }));
