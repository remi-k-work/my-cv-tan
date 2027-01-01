// react
import { useEffect, useRef, useState } from "react";

// services, features, and other libraries
import { Array, Number, Option, pipe } from "effect";
import { useMotionValue, useSpring } from "motion/react";
import { parallaxOffsetPercent } from "@/features/experience/domain/helpers";

// constants
import { PARALLAX_LAYER_ATTRIBUTE } from "@/features/experience/domain/constants";
import { SPRINGS } from "@/lib/motion-tokens";
const PARALLAX_LAYER_SELECTOR = `[${PARALLAX_LAYER_ATTRIBUTE}]`;

// types
import type { EmblaCarouselType, EmblaEventType } from "embla-carousel";
import type { MotionValue } from "motion/react";

export interface EmblaNavigationState {
  selectedIndex: number;
  snapCount: number;
  canScrollPrev: boolean;
  canScrollNext: boolean;
}

export interface EmblaRail {
  navigationState: EmblaNavigationState;
  smoothProgress: MotionValue<number>;
}

const sameNavigationState = (left: EmblaNavigationState, right: EmblaNavigationState) =>
  left.selectedIndex === right.selectedIndex &&
  left.snapCount === right.snapCount &&
  left.canScrollPrev === right.canScrollPrev &&
  left.canScrollNext === right.canScrollNext;

// One Embla subscription for the slider rail, keeping three separate notification channels:
// navigation state re-renders only when a navigation fact actually changes, progress writes to
// its spring-smoothed motion value on scroll frames, and parallax writes layer transforms
// directly with no React state
export function useEmblaRail(emblaApi: EmblaCarouselType | undefined): EmblaRail {
  const [navigationState, setNavigationState] = useState<EmblaNavigationState>({
    selectedIndex: 0,
    snapCount: 0,
    canScrollPrev: false,
    canScrollNext: true,
  });
  const progress = useMotionValue(0);
  const smoothProgress = useSpring(progress, SPRINGS.snappy);
  const tweenNodes = useRef<ReadonlyArray<HTMLElement | null>>([]);

  useEffect(
    () =>
      Option.match(Option.fromNullishOr(emblaApi), {
        onNone: () => {},
        onSome: (api) => {
          // reInit and select can fire with unchanged values (every resize observation, internal
          // reselections), so each event is compared before it is committed: a fresh object every
          // time would re-render the whole rail for an event that changed nothing
          const updateNavigationState = (nextApi: EmblaCarouselType) =>
            setNavigationState((previous) => {
              const next: EmblaNavigationState = {
                selectedIndex: nextApi.selectedScrollSnap(),
                snapCount: Array.length(nextApi.scrollSnapList()),
                canScrollPrev: nextApi.canScrollPrev(),
                canScrollNext: nextApi.canScrollNext(),
              };

              return sameNavigationState(previous, next) ? previous : next;
            });

          const updateProgress = (nextApi: EmblaCarouselType) => {
            progress.set(Number.clamp(nextApi.scrollProgress(), { minimum: 0, maximum: 1 }));
          };

          const setTweenNodes = (nextApi: EmblaCarouselType) => {
            tweenNodes.current = Array.map(nextApi.slideNodes(), (slideNode) => slideNode.querySelector<HTMLElement>(PARALLAX_LAYER_SELECTOR));
          };

          const tweenParallax = (nextApi: EmblaCarouselType, eventName?: EmblaEventType) => {
            const engine = nextApi.internalEngine();
            const scrollProgress = nextApi.scrollProgress();
            const slidesInView = nextApi.slidesInView();
            const isScrollEvent = eventName === "scroll";

            Array.forEach(nextApi.scrollSnapList(), (scrollSnap, snapIndex) => {
              Array.forEach(engine.slideRegistry[snapIndex], (slideIndex) => {
                if (isScrollEvent && !Array.contains(slidesInView, slideIndex)) return;

                // One slide width of rail travel is the distance between adjacent snaps for centred slides
                const snapStep = Option.match(Array.get(engine.slideRects, slideIndex), {
                  onNone: () => 0,
                  onSome: (rect) => (engine.limit.length > 0 ? rect.width / engine.limit.length : 0),
                });

                pipe(
                  Array.get(tweenNodes.current, slideIndex),
                  Option.flatMap(Option.fromNullishOr),
                  Option.match({
                    onNone: () => {},
                    onSome: (layer) => {
                      layer.style.transform = `translateX(${parallaxOffsetPercent(scrollSnap, scrollProgress, snapStep)}%)`;
                    },
                  })
                );
              });
            });
          };

          const onReInit = (nextApi: EmblaCarouselType, eventName?: EmblaEventType) => {
            updateNavigationState(nextApi);
            updateProgress(nextApi);
            setTweenNodes(nextApi);
            tweenParallax(nextApi, eventName);
          };

          const onSelect = (nextApi: EmblaCarouselType, eventName?: EmblaEventType) => {
            updateNavigationState(nextApi);
            updateProgress(nextApi);
            tweenParallax(nextApi, eventName);
          };

          const onScroll = (nextApi: EmblaCarouselType, eventName?: EmblaEventType) => {
            updateProgress(nextApi);
            tweenParallax(nextApi, eventName);
          };

          setTweenNodes(api);
          tweenParallax(api);
          updateProgress(api);
          updateNavigationState(api);

          api.on("reInit", onReInit).on("select", onSelect).on("scroll", onScroll);

          return () => {
            api.off("reInit", onReInit).off("select", onSelect).off("scroll", onScroll);
          };
        },
      }),
    [emblaApi, progress]
  );

  return { navigationState, smoothProgress };
}
