// react
import { useLayoutEffect } from "react";

// services, features, and other libraries
import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { Clear, Publish } from "@/features/typewriter/domain/models";
import { typewriterReplayAtom } from "@/features/typewriter/state/typewriter";

// types
import type { TypewriterPlayback } from "@/features/typewriter/domain/models";

// The React binding for the replay seam: publish once before paint on mount and Manuscript change,
// clear once on unmount, and return the resolved playback only. The unmount-only effect keeps a
// Manuscript change to one Publish with no pre-clear, because Publish owns the restart semantics.
export function useTypewriterReplay(manuscript: string): TypewriterPlayback {
  const setReplay = useAtomSet(typewriterReplayAtom);
  const playback = useAtomValue(typewriterReplayAtom);

  useLayoutEffect(() => {
    setReplay(Publish({ manuscript }));
  }, [setReplay, manuscript]);

  useLayoutEffect(() => () => setReplay(Clear()), [setReplay]);

  return playback;
}
