import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { Option, Record, String, pipe } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { CARET_LEAD_IN_MILLIS, PREVIEW_HOLD_MILLIS, PREVIEW_PLAYBACK } from "@/features/typewriter/domain/constants";
import type { TypewriterPlayback } from "@/features/typewriter/domain/models";
import { Clear, Publish, typewriterReplayAtom } from "../typewriter";

const createRegistry = (options?: Parameters<typeof AtomRegistry.make>[0]) => AtomRegistry.make(options);

const makeRegistry = (options?: Parameters<typeof AtomRegistry.make>[0]) => {
  const registry = createRegistry(options);
  const unmount = registry.mount(typewriterReplayAtom);
  return {
    registry,
    dispose: () => {
      unmount();
      registry.dispose();
    },
  };
};

const firstParagraphText = (playback: TypewriterPlayback) =>
  pipe(
    playback.phase === "typing" ? Record.get(playback.snapshot, "0") : Option.none(),
    Option.map((entry) => entry.text),
    Option.getOrElse(() => "")
  );

const advanceToTyping = () => vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS);

describe("typewriter replay atom", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reads preview with no input", () => {
    const { registry, dispose } = makeRegistry();
    try {
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);
    } finally {
      dispose();
    }
  });

  it("starts playback from preview when published", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      registry.set(typewriterReplayAtom, Publish({ manuscript: "Hello there." }));
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS);
      expect(registry.get(typewriterReplayAtom).phase).toBe("blinking");

      await vi.advanceTimersByTimeAsync(CARET_LEAD_IN_MILLIS);
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");
    } finally {
      dispose();
    }
  });

  it("clears to preview and interrupts the running stream", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      const emissions: Array<TypewriterPlayback> = [];
      const unsubscribe = registry.subscribe(typewriterReplayAtom, (playback) => emissions.push(playback));

      registry.set(typewriterReplayAtom, Publish({ manuscript: "Hello there, this keeps typing for a while." }));
      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS + 200);
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");
      expect(String.isNonEmpty(firstParagraphText(registry.get(typewriterReplayAtom)))).toBe(true);

      registry.set(typewriterReplayAtom, Clear());
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);
      const emissionCount = emissions.length;

      await vi.advanceTimersByTimeAsync(10_000);
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);
      expect(emissions.length).toBe(emissionCount);
      unsubscribe();
    } finally {
      dispose();
    }
  });

  it("replays from preview with no leftover text when reopened", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      const manuscript = "Hello there, replay works.";
      registry.set(typewriterReplayAtom, Publish({ manuscript }));
      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS + 200);
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");
      expect(String.isNonEmpty(firstParagraphText(registry.get(typewriterReplayAtom)))).toBe(true);

      registry.set(typewriterReplayAtom, Clear());
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      registry.set(typewriterReplayAtom, Publish({ manuscript }));
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      await advanceToTyping();
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");
      expect(firstParagraphText(registry.get(typewriterReplayAtom))).toBe("");
    } finally {
      dispose();
    }
  });

  it("restarts from preview and interrupts the previous stream on a Manuscript change", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      registry.set(typewriterReplayAtom, Publish({ manuscript: "Alpha starts the first performance and keeps typing." }));
      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS + 200);
      expect(String.isNonEmpty(firstParagraphText(registry.get(typewriterReplayAtom)))).toBe(true);

      registry.set(typewriterReplayAtom, Publish({ manuscript: "Beta begins a second performance." }));
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      await advanceToTyping();
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");
      expect(firstParagraphText(registry.get(typewriterReplayAtom))).toBe("");
    } finally {
      dispose();
    }
  });

  it("restarts from preview on a duplicate publish of the same Manuscript", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      const manuscript = "The same Manuscript restarts the performance.";
      registry.set(typewriterReplayAtom, Publish({ manuscript }));
      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS + 200);
      expect(String.isNonEmpty(firstParagraphText(registry.get(typewriterReplayAtom)))).toBe(true);

      registry.set(typewriterReplayAtom, Publish({ manuscript }));
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      await advanceToTyping();
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");
      expect(firstParagraphText(registry.get(typewriterReplayAtom))).toBe("");
    } finally {
      dispose();
    }
  });

  it("replays from preview after a short idle TTL sweeps an unmounted registry", async () => {
    const registry = createRegistry({ defaultIdleTTL: 10 });
    const unmount = registry.mount(typewriterReplayAtom);
    try {
      const manuscript = "Short idle TTL never leaves leftover text behind.";
      registry.set(typewriterReplayAtom, Publish({ manuscript }));
      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS + 200);
      expect(String.isNonEmpty(firstParagraphText(registry.get(typewriterReplayAtom)))).toBe(true);

      registry.set(typewriterReplayAtom, Clear());
      unmount();
      await vi.advanceTimersByTimeAsync(1000);

      const remount = registry.mount(typewriterReplayAtom);
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      registry.set(typewriterReplayAtom, Publish({ manuscript }));
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      await advanceToTyping();
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");
      expect(firstParagraphText(registry.get(typewriterReplayAtom))).toBe("");
      remount();
    } finally {
      registry.dispose();
    }
  });

  it("keeps state independent across fresh registries", async () => {
    const first = makeRegistry();
    const second = makeRegistry();
    try {
      first.registry.set(typewriterReplayAtom, Publish({ manuscript: "Registry alpha starts typing." }));
      expect(second.registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS);
      expect(first.registry.get(typewriterReplayAtom).phase).toBe("blinking");
      expect(second.registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      second.registry.set(typewriterReplayAtom, Publish({ manuscript: "Registry beta starts typing." }));
      await vi.advanceTimersByTimeAsync(CARET_LEAD_IN_MILLIS);
      expect(first.registry.get(typewriterReplayAtom).phase).toBe("typing");
      expect(second.registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS - CARET_LEAD_IN_MILLIS);
      expect(second.registry.get(typewriterReplayAtom).phase).toBe("blinking");
    } finally {
      first.dispose();
      second.dispose();
    }
  });

  it("drives playback through a fresh registry without the shared client runtime", async () => {
    const registry = createRegistry();
    const unmount = registry.mount(typewriterReplayAtom);
    try {
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);

      registry.set(typewriterReplayAtom, Publish({ manuscript: "Hello from a fresh registry." }));
      await advanceToTyping();
      expect(registry.get(typewriterReplayAtom).phase).toBe("typing");

      registry.set(typewriterReplayAtom, Clear());
      expect(registry.get(typewriterReplayAtom)).toEqual(PREVIEW_PLAYBACK);
    } finally {
      unmount();
      registry.dispose();
    }
  });
});
