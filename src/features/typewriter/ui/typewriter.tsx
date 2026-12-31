// react
import { memo, useEffect, useState, useSyncExternalStore } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array, Option, Record, String } from "effect";
import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";
import { typewriterAtom, typewriterInputAtom } from "@/features/typewriter/state/typewriter";

// components
import { ManuscriptParagraphs, ManuscriptRhythm } from "./manuscript";

// types
import type { ParagraphStatus } from "@/features/typewriter/domain/models";
type OpeningPhase = "preview" | "blinking" | "typing";

interface TypewriterProps {
  manuscript: string;
}

interface ParagraphsProps {
  paragraphs: ReadonlyArray<string>;
}

interface MountedTypewriterProps extends ParagraphsProps {
  manuscript: string;
}

interface AnimatedParagraphProps {
  fullText: string;
  visibleText: string;
  status: ParagraphStatus;
}

// constants
import { CARET_LEAD_IN_MILLIS, EMPTY_SNAPSHOT, PREVIEW_HOLD_MILLIS } from "@/features/typewriter/domain/constants";
import { TYPEWRITER_PARAGRAPH_CLASS } from "./constants";

// The client-only choreography opts in after mount: the server render and hydration pass stay plain Manuscript
const noopSubscribe = () => () => {};
const getMountedSnapshot = () => true;
const getMountedServerSnapshot = () => false;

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
// Wave snapshots update one Paragraph at a time; primitive props let the other Paragraphs skip
// rendering their reserved-text and typed-text spans on each character update
export const AnimatedParagraph = memo(function AnimatedParagraph({ fullText, visibleText, status }: AnimatedParagraphProps) {
  return (
    <p className={cn(TYPEWRITER_PARAGRAPH_CLASS, "grid")}>
      <span className="col-start-1 row-start-1 opacity-0">{fullText}</span>
      <span
        aria-hidden="true"
        className={cn("col-start-1 row-start-1 transition-[color,opacity] duration-300 ease-in-out", status === "completed" && "opacity-75")}
      >
        {visibleText}
        {status === "active" ? <Caret isEmpty={String.isEmpty(visibleText)} /> : null}
      </span>
    </p>
  );
});

// Client-only caret lead-in: the reserved-space stack stays empty with the caret on the first Paragraph
function CaretLeadIn({ paragraphs }: ParagraphsProps) {
  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (fullText, index) => (
        <AnimatedParagraph key={index} fullText={fullText} visibleText="" status={index === 0 ? "active" : "pending"} />
      ))}
    </ManuscriptRhythm>
  );
}

// Mounted-only animated view: reading the module-scope atom here keeps SSR, hydration, preview, and lead-in off the stream
function AnimatedTypewriter({ paragraphs }: ParagraphsProps) {
  const typewriter = useAtomValue(typewriterAtom);
  const snapshot = AsyncResult.getOrElse(typewriter, () => EMPTY_SNAPSHOT);
  const isRunning = AsyncResult.isWaiting(typewriter);
  const settled =
    !isRunning &&
    Array.every(
      paragraphs,
      (paragraph, index) => String.isEmpty(String.trim(paragraph)) || Option.exists(Record.get(snapshot, `${index}`), ({ status }) => status === "completed")
    );

  // Once the performance completes, converge back to the plain single-copy paragraph markup
  if (settled) return <ManuscriptParagraphs paragraphs={paragraphs} />;

  // Before the first snapshot arrives, keep the first Paragraph's caret anchored after lead-in
  const hasSnapshotEntry = Array.isArrayNonEmpty(Record.keys(snapshot));

  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (fullText, index) => {
        const entry = Record.get(snapshot, `${index}`);
        const fallbackStatus: ParagraphStatus = isRunning && !hasSnapshotEntry && index === 0 ? "active" : "pending";
        const status = Option.match(entry, {
          onNone: () => fallbackStatus,
          onSome: ({ status }) => status,
        });
        const visibleText = Option.match(entry, {
          onNone: () => "",
          onSome: ({ text }) => text,
        });

        return <AnimatedParagraph key={index} fullText={fullText} visibleText={visibleText} status={status} />;
      })}
    </ManuscriptRhythm>
  );
}

// Mounted-only choreography and explicit input publication: unmounting clears the input so the
// derived playback atom invalidates and interrupts any running fiber for a fresh replay
function MountedTypewriter({ manuscript, paragraphs }: MountedTypewriterProps) {
  const setTypewriterInput = useAtomSet(typewriterInputAtom);
  const [phase, setPhase] = useState<OpeningPhase>("preview");

  useEffect(() => {
    setTypewriterInput(Option.some(manuscript));
    return () => setTypewriterInput(Option.none());
  }, [setTypewriterInput, manuscript]);

  // Preview holds the plain Manuscript while the article rises, then the caret leads into typing
  useEffect(() => {
    if (phase === "preview") {
      const timeout = setTimeout(() => setPhase("blinking"), PREVIEW_HOLD_MILLIS);
      return () => clearTimeout(timeout);
    }

    if (phase === "blinking") {
      const timeout = setTimeout(() => setPhase("typing"), CARET_LEAD_IN_MILLIS);
      return () => clearTimeout(timeout);
    }
  }, [phase]);

  if (phase === "preview") return <ManuscriptParagraphs paragraphs={paragraphs} />;
  if (phase === "blinking") return <CaretLeadIn paragraphs={paragraphs} />;

  return <AnimatedTypewriter paragraphs={paragraphs} />;
}

export function Typewriter({ manuscript }: TypewriterProps) {
  // The opening choreography is client-only: SSR, hydration, and the pre-mount render keep the plain
  // Manuscript, and the Typewriter atoms stay unread until after mount; useSyncExternalStore yields
  // false for the server render and hydration pass, then true — no setState-in-effect
  const isMounted = useSyncExternalStore(noopSubscribe, getMountedSnapshot, getMountedServerSnapshot);
  const paragraphs = manuscriptParagraphs(manuscript);

  if (!isMounted) return <ManuscriptParagraphs paragraphs={paragraphs} />;

  // Keying by Manuscript restarts preview and republishes the explicit input when the text changes while mounted
  return <MountedTypewriter key={manuscript} manuscript={manuscript} paragraphs={paragraphs} />;
}
