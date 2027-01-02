// react
import { memo, useCallback, useId, useMemo } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array, String } from "effect";
import useEmblaCarousel from "embla-carousel-react";
import { useGT } from "gt-tanstack-start";
import { useEmblaRail } from "@/features/experience/hooks/use-embla-rail";

// components
import { Slide } from "./slide";
import { Dot } from "./buttons/dot";
import { Next } from "./buttons/next";
import { Prev } from "./buttons/prev";
import { ProgressScrubber } from "./progress-scrubber";

// types
import type { EmblaCarouselType } from "embla-carousel";
import type { EmblaNavigationState } from "@/features/experience/hooks/use-embla-rail";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

interface ExperienceSliderProps {
  experienceList: ExperienceList;
  labelledBy: string;
}

interface SliderControlsProps {
  emblaApi: EmblaCarouselType | undefined;
  frameLayoutId: string;
  navigationState: EmblaNavigationState;
  total: number;
}

const formatPosition = (position: number) => String.padStart(`${position}`, 2, "0");

// The slide frame's two class sets are static per selection state, so they are merged once at
// module scope instead of re-running tailwind-merge for every frame on every selection flip
const SLIDE_FRAME_CLASSES = "min-w-0 shrink-0 grow-0 basis-[86%] transition-[scale,opacity] duration-400 ease-in-out sm:basis-[80%]";
const SLIDE_FRAME_DIMMED_CLASSES = cn(SLIDE_FRAME_CLASSES, "scale-[0.94] opacity-60");

// The carousel shell's two grid class sets are static per scrubber presence, so they are merged once
// at module scope instead of re-running tailwind-merge on every selection flip
const SLIDER_GRID_CLASSES = "grid grid-cols-[auto_1fr] gap-4";
const SLIDER_GRID_WITH_SCRUBBER_CLASSES = cn(
  SLIDER_GRID_CLASSES,
  "grid-rows-[auto_1fr_auto] [grid-template-areas:'scrubber_scrubber''viewport_viewport''prevnext_dots']"
);
const SLIDER_GRID_WITHOUT_SCRUBBER_CLASSES = cn(SLIDER_GRID_CLASSES, "grid-rows-[1fr_auto] [grid-template-areas:'viewport_viewport''prevnext_dots']");

function SliderControls({ emblaApi, frameLayoutId, navigationState, total }: SliderControlsProps) {
  const { selectedIndex, snapCount, canScrollPrev, canScrollNext } = navigationState;
  const counter = `${formatPosition(selectedIndex + 1)} / ${formatPosition(total)}`;

  // Keep the action props stable so the memoized dots and rail buttons rebuild only when their
  // own selection or disabled state changes
  const selectSlide = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi]
  );
  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);
  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  return (
    <>
      <div className="flex items-center gap-4 [grid-area:prevnext]">
        <Prev disabled={!canScrollPrev} onPrev={scrollPrev} />
        <Next disabled={!canScrollNext} onNext={scrollNext} />
        <span className="text-sm tracking-widest text-text-2 tabular-nums select-none">{counter}</span>
      </div>
      <ul className="flex flex-wrap items-center justify-end gap-1 [grid-area:dots]">
        {snapCount > 0 &&
          Array.makeBy(snapCount, (index) => (
            <li key={index}>
              <Dot index={index} selected={index === selectedIndex} onSelect={selectSlide} frameLayoutId={frameLayoutId} />
            </li>
          ))}
      </ul>
    </>
  );
}

interface SlideFrameProps {
  experience: Experience;
  isSelected: boolean;
  slideLabel: string;
  // The frame's localized "N of M" position from the slider's cached label array, so the frame stays
  // a pure, hook-free component; string props compare by value, so the memo bail-out is unchanged
  positionLabel: string;
}

// One Embla slide frame: the selection-dependent scale/inert wrapper around a memoized Slide. A
// selection flip changes isSelected for exactly two frames, so memo keeps the other frames out of
// the rebuild, the same bail Slide and Dot rely on
const SlideFrame = memo(function SlideFrame({ experience, isSelected, slideLabel, positionLabel }: SlideFrameProps) {
  return (
    <div
      className={isSelected ? SLIDE_FRAME_CLASSES : SLIDE_FRAME_DIMMED_CLASSES}
      role="group"
      aria-roledescription={slideLabel}
      aria-label={positionLabel}
      inert={!isSelected}
    >
      <Slide experience={experience} isSelected={isSelected} />
    </div>
  );
});

export function ExperienceSlider({ experienceList, labelledBy }: ExperienceSliderProps) {
  const t = useGT();
  const [emblaRef, emblaApi] = useEmblaCarousel();
  const { navigationState, smoothProgress } = useEmblaRail(emblaApi);
  const { selectedIndex } = navigationState;

  // Unique per slider, so the selected dot's frame springs within this carousel and never across the two on the homepage
  const frameLayoutId = useId();

  const total = Array.length(experienceList);
  const hasScrubber = total > 1;

  // Selection flips re-render the slider, but the "N of M" labels are a pure function of the message
  // binder and the list size: building them once keeps the per-slide GT template resolution (a tree
  // build and lookup for every frame) off the flip path, and the cached strings hand SlideFrame and
  // the live region the exact values the memo bail-out and the announcement already compare by
  const positionLabels = useMemo(() => Array.makeBy(total, (index) => t`${{ number: index + 1 }} of ${{ total }}`), [t, total]);
  const announcement = positionLabels[selectedIndex];
  const carouselLabel = t`carousel`;
  const slideLabel = t`slide`;

  return (
    <div
      className={hasScrubber ? SLIDER_GRID_WITH_SCRUBBER_CLASSES : SLIDER_GRID_WITHOUT_SCRUBBER_CLASSES}
      role="region"
      aria-roledescription={carouselLabel}
      aria-labelledby={labelledBy}
    >
      {hasScrubber && <ProgressScrubber progress={smoothProgress} />}
      <div ref={emblaRef} className="overflow-clip [grid-area:viewport]">
        <div className="flex touch-pan-y touch-pinch-zoom">
          {Array.map(experienceList, (experience, index) => (
            <SlideFrame
              key={experience.slug}
              experience={experience}
              isSelected={index === selectedIndex}
              slideLabel={slideLabel}
              positionLabel={positionLabels[index]}
            />
          ))}
        </div>
      </div>
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>
      <SliderControls emblaApi={emblaApi} frameLayoutId={frameLayoutId} navigationState={navigationState} total={total} />
    </div>
  );
}
