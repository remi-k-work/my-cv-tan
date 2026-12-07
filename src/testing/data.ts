import { Effect } from "effect";
import type { Data } from "@/features/data/services/data";

export const unavailableData: Data["Service"] = {
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedNone,
  educationList: () => Effect.succeedNone,
};
