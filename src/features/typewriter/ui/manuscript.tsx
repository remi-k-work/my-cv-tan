// services, features, and other libraries
import { Array } from "effect";

// types
interface ManuscriptProps {
  paragraphs: ReadonlyArray<string>;
}

// The static, SSR-first surface: every Paragraph is plain visible text with no animation machinery
export function Manuscript({ paragraphs }: ManuscriptProps) {
  return Array.map(paragraphs, (paragraph, index) => (
    <p key={index} className="mx-auto min-h-12 max-w-[35ch] text-center text-wrap sm:min-h-auto sm:max-w-prose">
      {paragraph}
    </p>
  ));
}
