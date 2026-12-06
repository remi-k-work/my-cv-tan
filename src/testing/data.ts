import { Effect } from "effect";
import { RequiredDataError } from "@/domain/errors";
import type { Data } from "@/features/data/services/data";

const unavailable = (dataset: string) => Effect.fail(new RequiredDataError({ dataset, message: `test unavailable: ${dataset}` }));

export const unavailableData: Data["Service"] = {
  randomPageHighlights: Effect.succeedNone,
  experienceList: Effect.succeedNone,
  educationList: Effect.succeedNone,
  sourceExperienceList: unavailable("experience list"),
  sourceEducationList: unavailable("education list"),
};
