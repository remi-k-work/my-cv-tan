// services, features, and other libraries
import { Data } from "effect";

// types
export type TypewriterOp = Data.TaggedEnum<{
  readonly TypeChars: { readonly text: string };
  readonly DeleteChars: { readonly count: number };
  readonly Pause: { readonly millis: number };
}>;

export interface TypewriterFrame {
  readonly index: number;
  readonly text: string;
}

// The frame before the first emission: nothing typed yet, so every paragraph renders empty
export const NOT_STARTED: TypewriterFrame = { index: -1, text: "" };

export const { TypeChars, DeleteChars, Pause } = Data.taggedEnum<TypewriterOp>();
