import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { Match, Option, Record, String, pipe } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { CARET_LEAD_IN_MILLIS, PREVIEW_HOLD_MILLIS, PREVIEW_PLAYBACK } from "@/features/typewriter/domain/constants";
import { Clear, Publish } from "@/features/typewriter/domain/models";
import type { ParagraphSnapshot, TypewriterPlayback } from "@/features/typewriter/domain/models";
import { typewriterReplayAtom } from "../typewriter";

const makeRegistry = (options?: Parameters<typeof AtomRegistry.make>[0]) => {
  const registry = AtomRegistry.make(options);
  const unmount = registry.mount(typewriterReplayAtom);
  return {
    registry,
    dispose: () => {
      unmount();
      registry.dispose();
    },
  };
};

const playbackOf = (registry: AtomRegistry.AtomRegistry) => registry.get(typewriterReplayAtom);

const publish = (registry: AtomRegistry.AtomRegistry, manuscript: string) => registry.set(typewriterReplayAtom, Publish({ manuscript }));

const clear = (registry: AtomRegistry.AtomRegistry) => registry.set(typewriterReplayAtom, Clear());

const firstParagraphText = (playback: TypewriterPlayback): string =>
  pipe(
    Match.value(playback),
    Match.when({ phase: "typing" }, ({ snapshot }) => Record.get(snapshot, "0")),
    Match.orElse(() => Option.none<ParagraphSnapshot>()),
    Option.map((entry) => entry.text),
    Option.getOrElse(() => "")
  );

const advanceToTyping = () => vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS);

const publishAndAdvanceIntoText = async (registry: AtomRegistry.AtomRegistry, manuscript: string) => {
  publish(registry, manuscript);
  await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS + CARET_LEAD_IN_MILLIS + 200);
  return playbackOf(registry);
};

const republishToFreshTyping = async (registry: AtomRegistry.AtomRegistry, manuscript: string) => {
  publish(registry, manuscript);
  const immediate = playbackOf(registry);
  await advanceToTyping();
  return { immediate, typing: playbackOf(registry) };
};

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
      expect(playbackOf(registry)).toEqual(PREVIEW_PLAYBACK);
    } finally {
      dispose();
    }
  });

  it("starts playback from preview when published", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      publish(registry, "Hello there.");
      expect(playbackOf(registry)).toEqual(PREVIEW_PLAYBACK);

      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS);
      expect(playbackOf(registry).phase).toBe("blinking");

      await vi.advanceTimersByTimeAsync(CARET_LEAD_IN_MILLIS);
      expect(playbackOf(registry).phase).toBe("typing");
    } finally {
      dispose();
    }
  });

  it("clears to preview and interrupts the running stream", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      const emissions: Array<TypewriterPlayback> = [];
      const unsubscribe = registry.subscribe(typewriterReplayAtom, (playback) => emissions.push(playback));

      const typing = await publishAndAdvanceIntoText(registry, "Hello there, this keeps typing for a while.");
      expect(typing.phase).toBe("typing");
      expect(String.isNonEmpty(firstParagraphText(typing))).toBe(true);

      clear(registry);
      expect(playbackOf(registry)).toEqual(PREVIEW_PLAYBACK);
      const emissionCount = emissions.length;

      await vi.advanceTimersByTimeAsync(10_000);
      expect(playbackOf(registry)).toEqual(PREVIEW_PLAYBACK);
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
      const typing = await publishAndAdvanceIntoText(registry, manuscript);
      expect(typing.phase).toBe("typing");
      expect(String.isNonEmpty(firstParagraphText(typing))).toBe(true);
      clear(registry);

      const { immediate, typing: replayed } = await republishToFreshTyping(registry, manuscript);
      expect(immediate).toEqual(PREVIEW_PLAYBACK);
      expect(replayed.phase).toBe("typing");
      expect(firstParagraphText(replayed)).toBe("");
    } finally {
      dispose();
    }
  });

  it("restarts from preview and interrupts the previous stream on a Manuscript change", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      const typing = await publishAndAdvanceIntoText(registry, "Alpha starts the first performance and keeps typing.");
      expect(typing.phase).toBe("typing");
      expect(String.isNonEmpty(firstParagraphText(typing))).toBe(true);

      const { immediate, typing: restarted } = await republishToFreshTyping(registry, "Beta begins a second performance.");
      expect(immediate).toEqual(PREVIEW_PLAYBACK);
      expect(restarted.phase).toBe("typing");
      expect(firstParagraphText(restarted)).toBe("");
    } finally {
      dispose();
    }
  });

  it("restarts from preview on a duplicate publish of the same Manuscript", async () => {
    const { registry, dispose } = makeRegistry();
    try {
      const manuscript = "The same Manuscript restarts the performance.";
      const typing = await publishAndAdvanceIntoText(registry, manuscript);
      expect(typing.phase).toBe("typing");
      expect(String.isNonEmpty(firstParagraphText(typing))).toBe(true);

      const { immediate, typing: restarted } = await republishToFreshTyping(registry, manuscript);
      expect(immediate).toEqual(PREVIEW_PLAYBACK);
      expect(restarted.phase).toBe("typing");
      expect(firstParagraphText(restarted)).toBe("");
    } finally {
      dispose();
    }
  });

  it("replays from preview after a short idle TTL sweeps an unmounted registry", async () => {
    const registry = AtomRegistry.make({ defaultIdleTTL: 10 });
    const unmount = registry.mount(typewriterReplayAtom);
    try {
      const manuscript = "Short idle TTL never leaves leftover text behind.";
      const typing = await publishAndAdvanceIntoText(registry, manuscript);
      expect(typing.phase).toBe("typing");
      expect(String.isNonEmpty(firstParagraphText(typing))).toBe(true);

      // Leave a non-preview performance behind before the sweep, so the remount proves the TTL reset
      unmount();
      await vi.advanceTimersByTimeAsync(1000);

      const remount = registry.mount(typewriterReplayAtom);
      const { immediate, typing: replayed } = await republishToFreshTyping(registry, manuscript);
      expect(immediate).toEqual(PREVIEW_PLAYBACK);
      expect(replayed.phase).toBe("typing");
      expect(firstParagraphText(replayed)).toBe("");
      remount();
    } finally {
      registry.dispose();
    }
  });

  it("keeps state independent across fresh registries", async () => {
    const first = makeRegistry();
    const second = makeRegistry();
    try {
      publish(first.registry, "Registry alpha starts typing.");
      expect(playbackOf(second.registry)).toEqual(PREVIEW_PLAYBACK);

      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS);
      expect(playbackOf(first.registry).phase).toBe("blinking");
      expect(playbackOf(second.registry)).toEqual(PREVIEW_PLAYBACK);

      publish(second.registry, "Registry beta starts typing.");
      await vi.advanceTimersByTimeAsync(CARET_LEAD_IN_MILLIS);
      expect(playbackOf(first.registry).phase).toBe("typing");
      expect(playbackOf(second.registry)).toEqual(PREVIEW_PLAYBACK);

      await vi.advanceTimersByTimeAsync(PREVIEW_HOLD_MILLIS - CARET_LEAD_IN_MILLIS);
      expect(playbackOf(second.registry).phase).toBe("blinking");
    } finally {
      first.dispose();
      second.dispose();
    }
  });

  it("drives playback through a fresh registry without the shared client runtime", async () => {
    const registry = AtomRegistry.make();
    const unmount = registry.mount(typewriterReplayAtom);
    try {
      expect(playbackOf(registry)).toEqual(PREVIEW_PLAYBACK);

      publish(registry, "Hello from a fresh registry.");
      await advanceToTyping();
      expect(playbackOf(registry).phase).toBe("typing");

      clear(registry);
      expect(playbackOf(registry)).toEqual(PREVIEW_PLAYBACK);
    } finally {
      unmount();
      registry.dispose();
    }
  });
});
