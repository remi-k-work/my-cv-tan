// services, features, and other libraries
import { Array } from "effect";
import { PARAGRAPH_CLASS } from "./paragraph";

// types
interface ManuscriptProps {
  paragraphs: ReadonlyArray<string>;
}

// The static, SSR-first surface: every Paragraph is plain visible text with no animation machinery
export function Manuscript({ paragraphs }: ManuscriptProps) {
  return Array.map(paragraphs, (paragraph, index) => (
    <p key={index} className={PARAGRAPH_CLASS}>
      {paragraph}
    </p>
  ));
}
