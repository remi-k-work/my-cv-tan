// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array, Option } from "effect";
import { useGT } from "gt-tanstack-start";
import { validatedHref } from "@/domain/urls";
import { experienceImagePath } from "@/features/experience/domain/images";

// types
import type { Experience } from "@/features/experience/domain/models";
import type { ExperienceScreenshotVariant } from "@/features/experience/domain/images";

interface ExperienceScreenshotsProps {
  experience: Experience;
}

interface ExperienceSlideScreenshotsProps extends ExperienceScreenshotsProps {
  isSelected: boolean;
}

type ScreenshotPresentation = { kind: "slide"; isSelected: boolean } | { kind: "page" } | { kind: "modal" };

interface ScreenShotsProps extends ExperienceScreenshotsProps {
  presentation: ScreenshotPresentation;
}

// constants
import { PARALLAX_LAYER_ATTRIBUTE } from "@/features/experience/domain/constants";
import { EXPERIENCE_SCREENSHOT_VARIANTS, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "@/features/experience/domain/images";

// Delays stay literal so Tailwind can generate the animation classes; the shared variants keep the UI and image sitemap aligned
const FADE_DELAY_CLASSES = { a: "[animation-delay:-9.6s]", b: "[animation-delay:6.4s]", c: "[animation-delay:22.4s]" } as const satisfies Record<
  ExperienceScreenshotVariant,
  string
>;
const FADE_CYCLE = Array.map(EXPERIENCE_SCREENSHOT_VARIANTS, (suffix) => ({ suffix, className: FADE_DELAY_CLASSES[suffix] }));

// The experience's cycling screenshots; links to the project's video or live site when it has one
function ScreenShots({ experience: { kind, role, company, imageName, liveLink, videoLink }, presentation }: ScreenShotsProps) {
  const t = useGT();
  const isSlide = presentation.kind === "slide";
  const priorityFirstFrame = presentation.kind !== "slide";
  const hasSharedElement = presentation.kind === "page" || (presentation.kind === "slide" && presentation.isSelected);

  const frames = Array.map(FADE_CYCLE, ({ suffix, className }, index) => (
    <img
      key={suffix}
      className={cn("col-span-full row-span-full aspect-video animate-fade-in-out opacity-0", isSlide && "size-full object-cover", className)}
      src={experienceImagePath(imageName, suffix)}
      width={SCREENSHOT_WIDTH}
      height={SCREENSHOT_HEIGHT}
      alt={`${role}, ${company}`}
      loading={index === 0 && priorityFirstFrame ? "eager" : "lazy"}
      decoding="async"
    />
  ));

  // The parallax layer is wider and taller than its clipped frame so the frame can pan across it;
  // the per-kind shared-element name stays on the clipped frame, never on the moving layer
  const shots = (
    <div
      className={cn("grid overflow-clip rounded-lg transition duration-300 ease-in-out", "group-hover:scale-105", isSlide && "relative aspect-video")}
      style={hasSharedElement ? { viewTransitionName: `experience-shot-${kind}` } : undefined}
    >
      {isSlide ? (
        <div className="absolute inset-y-[-25%] left-[-25%] grid w-[150%]" {...{ [PARALLAX_LAYER_ATTRIBUTE]: "" }}>
          {frames}
        </div>
      ) : (
        frames
      )}
    </div>
  );

  const video = validatedHref(videoLink);
  const href = Option.orElse(video, () => validatedHref(liveLink));
  const linkLabel = Option.match(video, {
    onNone: () => t`${{ role }}, ${{ company }} — Live Link`,
    onSome: () => t`${{ role }}, ${{ company }} — Watch Video`,
  });

  // The panel is the link when a destination survived validation, and the bare shots when none did
  return Option.match(href, {
    onNone: () => shots,
    onSome: (url) => (
      <a className="group" href={url} target="_blank" rel="noopener noreferrer" aria-label={linkLabel}>
        {shots}
      </a>
    ),
  });
}

// The slider is the only presentation that combines parallax with selection-dependent sharing.
export function ExperienceSlideScreenshots({ experience, isSelected }: ExperienceSlideScreenshotsProps) {
  return <ScreenShots experience={experience} presentation={{ kind: "slide", isSelected }} />;
}

// Page and modal screenshots use the uncropped frame and prioritize the first image; only the page shares its frame with the overview.
export function ExperiencePageScreenshots({ experience }: ExperienceScreenshotsProps) {
  return <ScreenShots experience={experience} presentation={{ kind: "page" }} />;
}

export function ExperienceModalScreenshots({ experience }: ExperienceScreenshotsProps) {
  return <ScreenShots experience={experience} presentation={{ kind: "modal" }} />;
}
