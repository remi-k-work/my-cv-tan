// services, features, and other libraries
import { Data } from "effect";

// types
export type TypewriterOp = Data.TaggedEnum<{
  readonly TypeChars: { readonly text: string };
  readonly DeleteChars: { readonly count: number };
  readonly Pause: { readonly millis: number };
}>;

export type ParagraphStatus = "pending" | "active" | "completed";

export interface ParagraphSnapshot {
  readonly text: string;
  readonly status: ParagraphStatus;
}

// Each entry is keyed by the Paragraph's original index; missing entries stay pending
export type TypewriterSnapshot = Readonly<Partial<Record<number, ParagraphSnapshot>>>;

export const { TypeChars, DeleteChars, Pause } = Data.taggedEnum<TypewriterOp>();
