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

export const { TypeChars, DeleteChars, Pause } = Data.taggedEnum<TypewriterOp>();
