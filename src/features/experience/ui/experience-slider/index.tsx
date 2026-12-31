// react
import { useCallback, useId } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array, String } from "effect";
import useEmblaCarousel from "embla-carousel-react";
import { useGT } from "gt-tanstack-start";
import { useEmblaSelect } from "@/features/experience/hooks/use-embla-select";
import { useEmblaParallax } from "@/features/experience/hooks/use-embla-parallax";
import { useEmblaProgress } from "@/features/experience/hooks/use-embla-progress";

// components
import { Slide } from "./slide";
import { Dot } from "./buttons/dot";
import { Next } from "./buttons/next";
import { Prev } from "./buttons/prev";
import { ProgressScrubber } from "./progress-scrubber";

// types
import type { EmblaCarouselType } from "embla-carousel";
import type { EmblaSelectState } from "@/features/experience/hooks/use-embla-select";
import type { ExperienceList } from "@/features/experience/domain/models";

interface ExperienceSliderProps {
  experienceList: ExperienceList;
  labelledBy: string;
}

interface SliderControlsProps {
  emblaApi: EmblaCarouselType | undefined;
  frameLayoutId: string;
  navigationState: EmblaSelectState;
  total: number;
}

const formatPosition = (position: number) => String.padStart(`${position}`, 2, "0");

// Declared at module scope (not nested inside ExperienceSlider) so that re-rendering the slider
// never recreates this component's type and forces its subtree to remount — which would reset the
// carousel navigation state and re-subscribe to Embla events; the same module-scope rule is applied
// to the route pages in src/routes/{-$slug}.tsx for the same reason. The slider owns the single
// navigation-state subscription so its state drives both these controls and per-slide inert: the
// viewport re-renders on snap changes (not on scroll frames), and the controls receive that state
// as a prop instead of subscribing themselves
function SliderControls({ emblaApi, frameLayoutId, navigationState, total }: SliderControlsProps) {
  const { selectedIndex, snapCount, canScrollPrev, canScrollNext } = navigationState;
  const counter = `${formatPosition(selectedIndex + 1)} / ${formatPosition(total)}`;
  // Keep the action prop stable so memoized dots update only when their own selection changes.
  const selectSlide = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi]
  );

  return (
    <>
      <div className="flex items-center gap-4 [grid-area:prevnext]">
        <Prev disabled={!canScrollPrev} onPrev={() => emblaApi?.scrollPrev()} />
        <Next disabled={!canScrollNext} onNext={() => emblaApi?.scrollNext()} />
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

export function ExperienceSlider({ experienceList, labelledBy }: ExperienceSliderProps) {
  const t = useGT();
  const [emblaRef, emblaApi] = useEmblaCarousel();
  useEmblaParallax(emblaApi);
  const smoothProgress = useEmblaProgress(emblaApi);
  const navigationState = useEmblaSelect(emblaApi);
  const { selectedIndex } = navigationState;

  // Unique per slider, so the selected dot's frame springs within this carousel and never across the two on the homepage
  const frameLayoutId = useId();

  const total = Array.length(experienceList);
  const hasScrubber = total > 1;
  const positionLabel = (number: number) => t`${{ number }} of ${{ total }}`;
  const announcement = positionLabel(selectedIndex + 1);
  const carouselLabel = t`carousel`;
  const slideLabel = t`slide`;

  return (
    <div
      className={cn(
        "grid grid-cols-[auto_1fr] gap-4",
        hasScrubber
          ? "grid-rows-[auto_1fr_auto] [grid-template-areas:'scrubber_scrubber''viewport_viewport''prevnext_dots']"
          : "grid-rows-[1fr_auto] [grid-template-areas:'viewport_viewport''prevnext_dots']"
      )}
      role="region"
      aria-roledescription={carouselLabel}
      aria-labelledby={labelledBy}
    >
      {hasScrubber && <ProgressScrubber progress={smoothProgress} />}
      <div ref={emblaRef} className="overflow-clip [grid-area:viewport]">
        <div className="flex touch-pan-y touch-pinch-zoom">
          {Array.map(experienceList, (experience, index) => (
            <div
              key={experience.slug}
              className={cn(
                "min-w-0 shrink-0 grow-0 basis-[86%] transition-[scale,opacity] duration-400 ease-in-out sm:basis-[80%]",
                index !== selectedIndex && "scale-[0.94] opacity-60"
              )}
              role="group"
              aria-roledescription={slideLabel}
              aria-label={positionLabel(index + 1)}
              inert={index !== selectedIndex}
            >
              <Slide experience={experience} sharedElement={index === selectedIndex} />
            </div>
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
