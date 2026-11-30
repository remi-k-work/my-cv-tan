// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { recoverDataFailure } from "@/features/data/domain/required";
import { txtResponse, txtUnavailableResponse } from "@/lib/http-response";
import { buildLlmsTxt, unavailableIndexBody } from "@/features/discovery/domain/llms";

// constants
import { DEFAULT_LANGUAGE } from "@/domain/constants";
import { LLMS_TXT_INDEX } from "@/domain/discovery";

// Encapsulates the llms.txt AI index against the Datasets service for testability and runtime composition
export class LlmsTxt extends Context.Service<
  LlmsTxt,
  {
    readonly document: Effect.Effect<Response>;
  }
>()("my-cv-v4-tan/features/discovery/services/LlmsTxt") {
  static readonly layer = Layer.effect(
    LlmsTxt,
    Effect.gen(function* () {
      const { experienceList } = yield* Datasets;

      // Re-run the dataset read for every request and recover outages without caching the failure
      const document = experienceList(DEFAULT_LANGUAGE).pipe(
        Effect.map((experiences) => txtResponse(buildLlmsTxt(experiences), LLMS_TXT_INDEX.url)),
        recoverDataFailure(
          () => "[LLMS.TXT]",
          () => txtUnavailableResponse(unavailableIndexBody(LLMS_TXT_INDEX.name), LLMS_TXT_INDEX.url)
        ),
        Effect.withSpan("LlmsTxt.document")
      );

      return LlmsTxt.of({ document });
    })
  );
}
