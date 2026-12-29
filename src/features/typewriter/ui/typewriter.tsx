// oxlint-disable react/set-state-in-effect

// react
import { useEffect, useState } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array } from "effect";
import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { typewriterAtom } from "@/features/typewriter/state/typewriter";

// components
import { Manuscript, ManuscriptRhythm } from "./manuscript";

// types
interface TypewriterProps {
  paragraphs: ReadonlyArray<string>;
}

interface AnimatedParagraphProps {
  fullText: string;
  visibleText: string;
  isActive: boolean;
  isRunning: boolean;
}

// constants
import { NOT_STARTED, PARAGRAPH_CLASS } from "@/features/typewriter/domain/constants";

// The inverted-sizer stack: the opacity-0 full text reserves the final box and stays in the
// accessibility tree, while the aria-hidden typed copy and inline cursor animate inside it
function AnimatedParagraph({ fullText, visibleText, isActive, isRunning }: AnimatedParagraphProps) {
  return (
    <p className={cn(PARAGRAPH_CLASS, "grid")}>
      <span className="col-start-1 row-start-1 opacity-0">{fullText}</span>
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {visibleText}
        {isActive && isRunning ? <span className="animate-cursor-blink">▋</span> : null}
      </span>
    </p>
  );
}

// Mounted-only animated view: reading the module-scope atom here keeps SSR and hydration off the stream
function AnimatedTypewriter({ paragraphs }: TypewriterProps) {
  const typewriter = useAtomValue(typewriterAtom);
  const currentFrame = AsyncResult.getOrElse(typewriter, () => NOT_STARTED);
  const isRunning = AsyncResult.isWaiting(typewriter);
  const settled = !isRunning && paragraphs.length > 0 && currentFrame.index === paragraphs.length - 1;

  // Once the performance completes, converge back to the plain single-copy paragraph markup
  if (settled) return <Manuscript paragraphs={paragraphs} />;

  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (fullText, index) => {
        const visibleText = index < currentFrame.index ? fullText : index === currentFrame.index ? currentFrame.text : "";

        return <AnimatedParagraph key={index} fullText={fullText} visibleText={visibleText} isActive={index === currentFrame.index} isRunning={isRunning} />;
      })}
    </ManuscriptRhythm>
  );
}

export function Typewriter({ paragraphs }: TypewriterProps) {
  // The blinking cursor is a client-only flourish: on the server (and the hydration render that must match it)
  // it stays absent, and the plain Manuscript appears only once the page is interactive
  const [isMounted, setIsMounted] = useState(false);

  // The post-mount render is the point of this gate: it opts the animated stack in only once the page is interactive
  useEffect(() => setIsMounted(true), []);

  if (!isMounted) return <Manuscript paragraphs={paragraphs} />;

  return <AnimatedTypewriter paragraphs={paragraphs} />;
}
