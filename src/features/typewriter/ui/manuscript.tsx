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
import { PARAGRAPH_CLASS } from "@/features/typewriter/domain/constants";

// The shared vertical-rhythm wrapper keeps preview, typing, and settle layout-identical
// Block flow preserves each Paragraph's full measure instead of shrinking short flex items
export function ManuscriptRhythm({ children }: ManuscriptRhythmProps) {
  return <div className="space-y-3 sm:space-y-4">{children}</div>;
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
