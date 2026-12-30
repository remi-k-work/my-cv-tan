// react
import { useEffect, useRef } from "react";

// services, features, and other libraries
import { Array, Number, Option, pipe } from "effect";

// types
import type { EmblaCarouselType, EmblaEventType } from "embla-carousel";

// constants
import { PARALLAX_LAYER_ATTRIBUTE } from "@/features/experience/domain/constants";

// Maximum counter-translation of the screenshot layer, as a percentage of the layer's own width.
// The layer's painted overhang and the rail's clip determine how much of this travel stays in view.
export const PARALLAX_MAX_OFFSET_PERCENT = 32;
const PARALLAX_LAYER_SELECTOR = `[${PARALLAX_LAYER_ATTRIBUTE}]`;

// Turns the gap between a slide's snap and the rail's scroll progress into the layer's
// counter-translation as a percentage of the layer width. snapStep is the normalized progress
// covered by one slide width, so one slide step reaches the maximum offset regardless of how many
// slides the rail holds; distances beyond that clamp and a single-slide rail stays at identity
export const parallaxOffsetPercent = (scrollSnap: number, scrollProgress: number, snapStep: number): number => {
  if (snapStep <= 0) return 0;
  const stepsFromSnap = (scrollProgress - scrollSnap) / snapStep;
  return Number.clamp(stepsFromSnap * PARALLAX_MAX_OFFSET_PERCENT, { minimum: -PARALLAX_MAX_OFFSET_PERCENT, maximum: PARALLAX_MAX_OFFSET_PERCENT });
};

// Embla's reference parallax tween: subscribe once, write each visible slide's layer transform
// directly on scroll frames (no React state), and re-measure layers when Embla re-initialises
export function useEmblaParallax(emblaApi: EmblaCarouselType | undefined): void {
  const tweenNodes = useRef<ReadonlyArray<HTMLElement | null>>([]);

  useEffect(() => {
    if (!emblaApi) return;

    const setTweenNodes = (api: EmblaCarouselType) => {
      tweenNodes.current = Array.map(api.slideNodes(), (slideNode) => slideNode.querySelector<HTMLElement>(PARALLAX_LAYER_SELECTOR));
    };

    const tweenParallax = (api: EmblaCarouselType, eventName?: EmblaEventType) => {
      const engine = api.internalEngine();
      const scrollProgress = api.scrollProgress();
      const slidesInView = api.slidesInView();
      const isScrollEvent = eventName === "scroll";

      Array.forEach(api.scrollSnapList(), (scrollSnap, snapIndex) => {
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

    const handleReInit = (api: EmblaCarouselType, eventName?: EmblaEventType) => {
      setTweenNodes(api);
      tweenParallax(api, eventName);
    };

    setTweenNodes(emblaApi);
    tweenParallax(emblaApi);

    emblaApi.on("reInit", handleReInit).on("scroll", tweenParallax).on("select", tweenParallax);

    return () => {
      emblaApi.off("reInit", handleReInit).off("scroll", tweenParallax).off("select", tweenParallax);
    };
  }, [emblaApi]);
}
