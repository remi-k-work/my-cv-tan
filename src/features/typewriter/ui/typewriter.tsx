// react
import { memo, useMemo, useSyncExternalStore } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array, Option, Record, String } from "effect";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";
import { useTypewriterReplay } from "@/features/typewriter/hooks/use-typewriter-replay";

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
import { TYPEWRITER_PARAGRAPH_CLASS } from "./constants";

// The client-only choreography opts in after mount: the server render and hydration pass stay plain Manuscript
const noopSubscribe = () => () => {};
const getMountedSnapshot = () => true;
const getMountedServerSnapshot = () => false;

// The class set is fully static, so it is merged once at module scope instead of re-running
// tailwind-merge on every frame an actively typing Paragraph renders
const PARAGRAPH_GRID_CLASS = cn(TYPEWRITER_PARAGRAPH_CLASS, "grid");

// The typed copy's two class sets are static per status, so they are merged once at module scope
// instead of re-running tailwind-merge on every character frame the typing phase renders
const TYPED_TEXT_CLASSES = "col-start-1 row-start-1 transition-[color,opacity] duration-300 ease-in-out";
const TYPED_TEXT_COMPLETED_CLASSES = cn(TYPED_TEXT_CLASSES, "opacity-75");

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
    <p className={PARAGRAPH_GRID_CLASS}>
      <span className="col-start-1 row-start-1 opacity-0">{fullText}</span>
      <span aria-hidden="true" className={status === "completed" ? TYPED_TEXT_COMPLETED_CLASSES : TYPED_TEXT_CLASSES}>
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

// Mounted-only view: the replay hook owns the publish/clear lifecycle, and the replay seam owns the
// full choreography, so a Manuscript change or reopen interrupts any fiber and restarts from preview
function MountedTypewriter({ manuscript }: MountedTypewriterProps) {
  const playback = useTypewriterReplay(manuscript);
  // Every phase view derives from one split, and typing re-renders this component on each
  // character frame while the snapshot changes; the split is a pure function of the Manuscript,
  // so memoizing it keeps the regex pipeline off the frames where only the snapshot moved
  const paragraphs = useMemo(() => manuscriptParagraphs(manuscript), [manuscript]);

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

  // Publishing the Manuscript through the replay seam restarts playback from preview without a remount
  return <MountedTypewriter manuscript={manuscript} />;
}
