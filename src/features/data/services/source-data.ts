// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Data } from "./data";
import { requireData } from "@/features/data/domain/required";
import { cacheSuccessful } from "@/lib/cache";

// constants
import { SOURCE_LANGUAGE } from "@/domain/language";

// The one Source-content lifecycle shared by every Machine document family
export class SourceData extends Context.Service<SourceData>()("my-cv-v4-tan/features/data/services/SourceData", {
  make: Effect.gen(function* () {
    const data = yield* Data;
    const experienceList = yield* cacheSuccessful(requireData(data.experienceList(SOURCE_LANGUAGE), "experience list"));
    const educationList = yield* cacheSuccessful(requireData(data.educationList(SOURCE_LANGUAGE), "education list"));

    return { experienceList, educationList } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
