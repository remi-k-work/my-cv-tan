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
  isCompleted: boolean;
  isRunning: boolean;
}

// constants
import { CARET_LEAD_IN_MILLIS, NOT_STARTED, PARAGRAPH_CLASS, PREVIEW_HOLD_MILLIS } from "@/features/typewriter/domain/constants";

type OpeningPhase = "preview" | "blinking" | "typing";

// The caret is a zero-width anchor with an absolutely positioned glyph: it adds no advance width,
// cannot wrap onto a new line, and never changes the line box at a Paragraph edge
function Caret({ isEmpty }: { isEmpty: boolean }) {
  return (
    <span aria-hidden="true" className="relative">
      {/* Keep the empty anchor on the text baseline before typing starts, without adding a wrap
          opportunity after the trailing typing space once characters are present */}
      {isEmpty ? "\uFEFF" : null}
      <span className="absolute bottom-0 left-0 animate-cursor-blink leading-none">▋</span>
    </span>
  );
}

// The inverted-sizer stack: the opacity-0 full text reserves the final box and stays in the
// accessibility tree, while the aria-hidden typed copy and overlay cursor animate inside it
function AnimatedParagraph({ fullText, visibleText, isActive, isCompleted, isRunning }: AnimatedParagraphProps) {
  return (
    <p className={cn(PARAGRAPH_CLASS, "grid")}>
      <span className="col-start-1 row-start-1 opacity-0">{fullText}</span>
      <span aria-hidden="true" className={cn("col-start-1 row-start-1 transition-[color,opacity] duration-300 ease-in-out", isCompleted && "opacity-75")}>
        {visibleText}
        {isActive && isRunning ? <Caret isEmpty={visibleText.length === 0} /> : null}
      </span>
    </p>
  );
}

// Client-only caret lead-in: the reserved-space stack stays empty with the caret on the first Paragraph
function CaretLeadIn({ paragraphs }: TypewriterProps) {
  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (fullText, index) => (
        <AnimatedParagraph key={index} fullText={fullText} visibleText="" isActive={index === 0} isCompleted={false} isRunning />
      ))}
    </ManuscriptRhythm>
  );
}

// Mounted-only animated view: reading the module-scope atom here keeps SSR, hydration,
// preview, and lead-in off the stream
function AnimatedTypewriter({ paragraphs }: TypewriterProps) {
  const typewriter = useAtomValue(typewriterAtom);
  const currentFrame = AsyncResult.getOrElse(typewriter, () => NOT_STARTED);
  const isRunning = AsyncResult.isWaiting(typewriter);
  const settled = !isRunning && paragraphs.length > 0 && currentFrame.index === paragraphs.length - 1;

  // Once the performance completes, converge back to the plain single-copy paragraph markup
  if (settled) return <Manuscript paragraphs={paragraphs} />;

  // Once a Paragraph reaches its full text mid-stream, hand the caret to the next empty Paragraph
  // for the breath; the final Paragraph keeps its caret through the closing breath instead
  const currentParagraph = currentFrame.index >= 0 && currentFrame.index < paragraphs.length ? paragraphs[currentFrame.index] : undefined;
  const isHandingOff =
    isRunning && currentParagraph !== undefined && currentFrame.index < paragraphs.length - 1 && currentFrame.text.trimEnd() === currentParagraph.trimEnd();

  // Before the first frame the caret stays anchored on the first Paragraph, with no gap after lead-in
  const activeIndex = currentFrame.index < 0 ? 0 : isHandingOff ? currentFrame.index + 1 : currentFrame.index;

  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (fullText, index) => {
        const visibleText = index < currentFrame.index ? fullText : index === currentFrame.index ? currentFrame.text : "";

        // Paragraphs before the active one, including the just-completed one during the breath handoff,
        // dim gently while the final Paragraph keeps full strength through its closing breath
        const isCompleted = index < activeIndex;

        return (
          <AnimatedParagraph
            key={index}
            fullText={fullText}
            visibleText={visibleText}
            isActive={index === activeIndex}
            isCompleted={isCompleted}
            isRunning={isRunning}
          />
        );
      })}
    </ManuscriptRhythm>
  );
}

export function Typewriter({ paragraphs }: TypewriterProps) {
  // The opening choreography is client-only: SSR, hydration, and the pre-mount render keep the plain
  // Manuscript, and the Typewriter atom stays unread until the typing phase
  const [isMounted, setIsMounted] = useState(false);
  const [phase, setPhase] = useState<OpeningPhase>("preview");

  // The post-mount render is the point of this gate: it opts the client-only opening in once the page is interactive
  useEffect(() => setIsMounted(true), []);

  // Preview holds the plain Manuscript while the article rises, then the caret leads into typing
  useEffect(() => {
    if (!isMounted) return;

    if (phase === "preview") {
      const timeout = setTimeout(() => setPhase("blinking"), PREVIEW_HOLD_MILLIS);
      return () => clearTimeout(timeout);
    }

    if (phase === "blinking") {
      const timeout = setTimeout(() => setPhase("typing"), CARET_LEAD_IN_MILLIS);
      return () => clearTimeout(timeout);
    }
  }, [isMounted, phase]);

  if (!isMounted || phase === "preview") return <Manuscript paragraphs={paragraphs} />;
  if (phase === "blinking") return <CaretLeadIn paragraphs={paragraphs} />;

  return <AnimatedTypewriter paragraphs={paragraphs} />;
}
