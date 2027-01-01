// react
import { useLayoutEffect } from "react";

// services, features, and other libraries
import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { Clear, Publish, typewriterReplayAtom } from "@/features/typewriter/state/typewriter";

// types
import type { TypewriterPlayback } from "@/features/typewriter/domain/models";

// The React binding for the replay seam: publish once before paint on mount and Manuscript change,
// clear once on unmount, and return the resolved playback only
export function useTypewriterReplay(manuscript: string): TypewriterPlayback {
  const setReplay = useAtomSet(typewriterReplayAtom);
  const playback = useAtomValue(typewriterReplayAtom);

  useLayoutEffect(() => {
    setReplay(Publish({ manuscript }));
    return () => setReplay(Clear());
  }, [setReplay, manuscript]);

  return playback;
}
