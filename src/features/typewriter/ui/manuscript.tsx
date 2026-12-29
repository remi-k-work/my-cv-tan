// services, features, and other libraries
import { Array } from "effect";

// types
interface ManuscriptProps {
  paragraphs: ReadonlyArray<string>;
}

// constants
import { PARAGRAPH_CLASS } from "@/features/typewriter/domain/constants";

// The static, SSR-first surface: every Paragraph is plain visible text with no animation machinery
export function Manuscript({ paragraphs }: ManuscriptProps) {
  return Array.map(paragraphs, (paragraph, index) => (
    <p key={index} className={PARAGRAPH_CLASS}>
      {paragraph}
    </p>
  ));
}
