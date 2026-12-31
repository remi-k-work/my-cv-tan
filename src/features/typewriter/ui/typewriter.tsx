// react
import { memo, useLayoutEffect, useSyncExternalStore } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array, Option, Record, String } from "effect";
import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";
import { typewriterAtom, typewriterInputAtom } from "@/features/typewriter/state/typewriter";

// components
import { Manuscript, ManuscriptParagraphs, ManuscriptRhythm } from "./manuscript";

// types
import type { ParagraphStatus, TypewriterSnapshot } from "@/features/typewriter/domain/models";

interface TypewriterProps {
  manuscript: string;
}

interface ParagraphsProps {
  paragraphs: ReadonlyArray<string>;
}

interface TypingParagraphsProps extends ParagraphsProps {
  snapshot: TypewriterSnapshot;
}

interface MountedTypewriterProps {
  manuscript: string;
}

interface AnimatedParagraphProps {
  fullText: string;
  visibleText: string;
  status: ParagraphStatus;
}

// constants
import { PREVIEW_PLAYBACK } from "@/features/typewriter/domain/constants";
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

// Mounted-only typing view: renders the latest playback snapshot without reading any stream itself
function TypingParagraphs({ paragraphs, snapshot }: TypingParagraphsProps) {
  return (
    <ManuscriptRhythm>
      {Array.map(paragraphs, (fullText, index) => {
        const entry = Record.get(snapshot, `${index}`);
        const status = Option.match(entry, {
          onNone: () => "pending" as const,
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

// Mounted-only view and explicit input publication: the derived playback atom owns the full
// choreography, while unmounting clears the input so a reopen interrupts any fiber and replays
function MountedTypewriter({ manuscript }: MountedTypewriterProps) {
  const setTypewriterInput = useAtomSet(typewriterInputAtom);
  const playbackResult = useAtomValue(typewriterAtom);
  const paragraphs = manuscriptParagraphs(manuscript);
  const playback = AsyncResult.getOrElse(playbackResult, () => PREVIEW_PLAYBACK);

  // Publish before paint so a Manuscript change never pairs new Paragraphs with the previous playback
  useLayoutEffect(() => {
    setTypewriterInput(Option.some(manuscript));
    return () => setTypewriterInput(Option.none());
  }, [setTypewriterInput, manuscript]);

  switch (playback.phase) {
    case "preview":
    case "settled":
      return <ManuscriptParagraphs paragraphs={paragraphs} />;
    case "blinking":
      return <CaretLeadIn paragraphs={paragraphs} />;
    case "typing":
      return <TypingParagraphs paragraphs={paragraphs} snapshot={playback.snapshot} />;
  }
}

export function Typewriter({ manuscript }: TypewriterProps) {
  // The opening choreography is client-only: SSR, hydration, and the pre-mount render keep the plain
  // Manuscript, and the Typewriter atoms stay unread until after mount; useSyncExternalStore yields
  // false for the server render and hydration pass, then true — no setState-in-effect
  const isMounted = useSyncExternalStore(noopSubscribe, getMountedSnapshot, getMountedServerSnapshot);

  if (!isMounted) return <Manuscript manuscript={manuscript} />;

  // Republishing the Manuscript input restarts the derived playback from preview without a remount
  return <MountedTypewriter manuscript={manuscript} />;
}
