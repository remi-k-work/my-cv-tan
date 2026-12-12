// services, features, and other libraries
import { Effect } from "effect";

// types
import type { Data } from "@/features/data/services/data";

// constants
export const unavailableData: Data["Service"] = {
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedNone,
  educationList: () => Effect.succeedNone,
};
