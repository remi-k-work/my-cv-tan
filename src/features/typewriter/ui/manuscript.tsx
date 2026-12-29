// services, features, and other libraries
import { Array } from "effect";

// types
import type { ReactNode } from "react";

interface ManuscriptProps {
  paragraphs: ReadonlyArray<string>;
}

interface ManuscriptRhythmProps {
  children: ReactNode;
}

// constants
import { MANUSCRIPT_CLASS, PARAGRAPH_CLASS } from "@/features/typewriter/domain/constants";

// The shared vertical-rhythm wrapper keeps preview, typing, and settle layout-identical
export function ManuscriptRhythm({ children }: ManuscriptRhythmProps) {
  return <div className={MANUSCRIPT_CLASS}>{children}</div>;
}

// The static, SSR-first surface: every Paragraph is plain visible text with no animation machinery
export function Manuscript({ paragraphs }: ManuscriptProps) {
  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (paragraph, index) => (
        <p key={index} className={PARAGRAPH_CLASS}>
          {paragraph}
        </p>
      ))}
    </ManuscriptRhythm>
  );
}
