// services, features, and other libraries
import { Array, Option, String } from "effect";
import { manuscriptParagraphs, splitOrphanTail } from "@/features/typewriter/domain/helpers";

// types
import type { ReactNode } from "react";

interface ManuscriptProps {
  manuscript: string;
}

interface ManuscriptParagraphsProps {
  paragraphs: ReadonlyArray<string>;
}

interface ManuscriptRhythmProps {
  children: ReactNode;
}

// constants
import { MANUSCRIPT_PARAGRAPH_CLASS } from "./constants";

// The shared vertical-rhythm wrapper keeps preview, typing, and settle vertical rhythm identical
// Block flow preserves each Paragraph's full measure instead of shrinking short flex items
export function ManuscriptRhythm({ children }: ManuscriptRhythmProps) {
  return <div className="space-y-3 sm:space-y-4">{children}</div>;
}

// The static, SSR-first surface: every Paragraph is plain visible text with no animation machinery;
// multi-word Paragraphs bind their last two words in a nowrap span so no orphan word lands alone;
// it shares geometry with the animated Typewriter but deliberately uses text-pretty instead of text-wrap
export function ManuscriptParagraphs({ paragraphs }: ManuscriptParagraphsProps) {
  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (paragraph, index) => (
        <p key={index} className={MANUSCRIPT_PARAGRAPH_CLASS}>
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

// The complete Manuscript surface owns its Paragraph split so callers pass the description text directly
export function Manuscript({ manuscript }: ManuscriptProps) {
  return <ManuscriptParagraphs paragraphs={manuscriptParagraphs(manuscript)} />;
}
