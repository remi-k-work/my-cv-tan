// react
import { useSyncExternalStore } from "react";

// services, features, and other libraries
import { useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";

// types
import type { PointerEvent } from "react";

// constants
import { SPRINGS } from "@/lib/motion-tokens";

// Tilt needs a precise pointer: a coarse one (touch) is busy dragging the carousel, where springs would fight Embla
const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

// How far the card may tip, in degrees, and the depth of the 3D space it tips in
const TILT_MAX_DEG = 6;
const TILT_PERSPECTIVE_PX = 1000;

// Peak opacity of the sheen that tracks the pointer across the card
const GLARE_OPACITY = 0.35;

const subscribeFinePointer = (onChange: () => void) => {
  const query = window.matchMedia(FINE_POINTER_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const getFinePointerSnapshot = () => window.matchMedia(FINE_POINTER_QUERY).matches;

// The server render and hydration pass emit no pointer handlers, matching the server-rendered markup
const getFinePointerServerSnapshot = () => false;

// Interactive card tilt: the card leans away from the pointer with gentle spring physics
// The tilt is a pure enhancement — the motion values start neutral, so the server-rendered
// markup is identical, and the handlers are not attached at all for coarse pointers
export function useTilt() {
  // Pointer position within the card as offsets from its center, from -0.5 (top/left edge) to +0.5 (bottom/right edge)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  // The pointer's side of the card leans back into the screen, smoothed into a soft physical tilt
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [TILT_MAX_DEG, -TILT_MAX_DEG]), SPRINGS.gentle);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-TILT_MAX_DEG, TILT_MAX_DEG]), SPRINGS.gentle);

  // The sheen follows the pointer and fades in while it hovers the card
  const glareX = useTransform(pointerX, [-0.5, 0.5], ["0%", "100%"]);
  const glareY = useTransform(pointerY, [-0.5, 0.5], ["0%", "100%"]);
  const glareImage = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, color-mix(in oklab, var(--accent) 45%, transparent), transparent 65%)`;
  const glareOpacity = useSpring(0, SPRINGS.gentle);

  // Whether the pointer is precise enough for tilt; useSyncExternalStore yields false for the server render and
  // hydration pass (so the markup matches), then the real, reactive value on the client — no setState-in-effect,
  // and hybrid or re-docked devices flip between the two without a reload
  const isFinePointer = useSyncExternalStore(subscribeFinePointer, getFinePointerSnapshot, getFinePointerServerSnapshot);

  function handlePointerMove(ev: PointerEvent<HTMLElement>) {
    // A held button means the pointer is dragging the carousel; the tilt must not fight it
    if (ev.buttons !== 0) return;

    const rect = ev.currentTarget.getBoundingClientRect();
    pointerX.set((ev.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((ev.clientY - rect.top) / rect.height - 0.5);
    glareOpacity.set(GLARE_OPACITY);
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
    glareOpacity.set(0);
  }

  return {
    // Fed to a motion element's style; transformPerspective bakes the 3D space into the element's own transform
    style: { rotateX, rotateY, transformPerspective: TILT_PERSPECTIVE_PX },
    handlers: isFinePointer ? { onPointerMove: handlePointerMove, onPointerLeave: handlePointerLeave } : undefined,
    glareStyle: { backgroundImage: glareImage, opacity: glareOpacity },
  } as const;
}
