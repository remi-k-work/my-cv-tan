// services, features, and other libraries
import { Data, Record } from "effect";

// types
export type TypewriterOp = Data.TaggedEnum<{
  readonly TypeChars: { readonly text: string };
  readonly DeleteChars: { readonly count: number };
  readonly Pause: { readonly millis: number };
}>;

export type ParagraphStatus = "pending" | "active" | "completed";

export interface OrphanTail {
  readonly head: string;
  readonly tail: string;
}

export interface ParagraphSnapshot {
  readonly text: string;
  readonly status: ParagraphStatus;
}

// Each entry is keyed by the Paragraph's original index; missing entries stay pending
export type TypewriterSnapshot = Record.ReadonlyRecord<string, ParagraphSnapshot>;

// The full playback state: opening and settled phases carry no snapshots, typing carries the latest wave snapshot
export type TypewriterPlayback =
  | { readonly phase: "preview" }
  | { readonly phase: "blinking" }
  | { readonly phase: "typing"; readonly snapshot: TypewriterSnapshot }
  | { readonly phase: "settled" };

export const { TypeChars, DeleteChars, Pause } = Data.taggedEnum<TypewriterOp>();

export type TypewriterReplayCommand = Data.TaggedEnum<{
  readonly Publish: { readonly manuscript: string };
  readonly Clear: {};
}>;

export const { Publish, Clear } = Data.taggedEnum<TypewriterReplayCommand>();
