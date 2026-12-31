// react
import { useEffect, useRef } from "react";

// services, features, and other libraries
import { Array, Option, pipe } from "effect";

// types
import type { EmblaCarouselType, EmblaEventType } from "embla-carousel";

// constants
import { PARALLAX_LAYER_ATTRIBUTE } from "@/features/experience/domain/constants";

// helpers
import { parallaxOffsetPercent } from "@/features/experience/domain/helpers";

const PARALLAX_LAYER_SELECTOR = `[${PARALLAX_LAYER_ATTRIBUTE}]`;

// Embla's reference parallax tween: subscribe once, write each visible slide's layer transform
// directly on scroll frames (no React state), and re-measure layers when Embla re-initialises
export function useEmblaParallax(emblaApi: EmblaCarouselType | undefined): void {
  const tweenNodes = useRef<ReadonlyArray<HTMLElement | null>>([]);

  useEffect(
    () =>
      Option.match(Option.fromNullishOr(emblaApi), {
        onNone: () => {},
        onSome: (api) => {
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

          const handleReInit = (nextApi: EmblaCarouselType, eventName?: EmblaEventType) => {
            setTweenNodes(nextApi);
            tweenParallax(nextApi, eventName);
          };

          setTweenNodes(api);
          tweenParallax(api);

          api.on("reInit", handleReInit).on("scroll", tweenParallax).on("select", tweenParallax);

          return () => {
            api.off("reInit", handleReInit).off("scroll", tweenParallax).off("select", tweenParallax);
          };
        },
      }),
    [emblaApi]
  );
}
