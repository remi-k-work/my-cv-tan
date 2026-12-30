// services, features, and other libraries
import { Array, Option, String } from "effect";
import { splitOrphanTail } from "@/features/typewriter/domain/helpers";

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

// The static, SSR-first surface: every Paragraph is plain visible text with no animation machinery;
// multi-word Paragraphs bind their last two words in a nowrap span so no orphan word lands alone
export function Manuscript({ paragraphs }: ManuscriptProps) {
  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (paragraph, index) => (
        <p key={index} className={PARAGRAPH_CLASS}>
          {Option.match(splitOrphanTail(paragraph), {
            onNone: () => paragraph,
            onSome: ({ head, tail }) => (
              <>
                {String.isEmpty(head) ? null : `${head} `}
                <span className="whitespace-nowrap">{tail}</span>
              </>
            ),
          })}
        </p>
      ))}
    </ManuscriptRhythm>
  );
}
