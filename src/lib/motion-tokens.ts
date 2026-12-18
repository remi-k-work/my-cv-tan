// types
import type { Transition } from "motion/react";

// Shared motion tokens — single source of truth for every animation in the app; easing.smooth
// stays because the CSS keyframes mirror it even though no component reads the token
export const MOTION_TOKENS = {
  duration: { normal: 0.35, slow: 0.6 },
  easing: { smooth: [0.22, 1, 0.36, 1] },
  distance: { sm: 8 },
  scale: { press: 0.95 },
} as const;

// Spring presets — physics-based transitions for natural feel; checked against motion's own
// transition shape, so a property it does not accept fails here rather than at a call site
export const SPRINGS = {
  snappy: { type: "spring", stiffness: 300, damping: 30 },
  gentle: { type: "spring", stiffness: 120, damping: 14 },
} as const satisfies Readonly<Record<string, Transition>>;
