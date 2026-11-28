// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { txtResponse } from "@/lib/http-response";
import { absoluteUrl } from "@/domain/urls";

// constants
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";

// Encapsulates robots.txt response construction as a service for runtime composition and testability
export class Robots extends Context.Service<
  Robots,
  {
    readonly document: Effect.Effect<Response>;
  }
>()("my-cv-v4-tan/features/discovery/services/Robots") {
  static readonly layer = Layer.succeed(
    Robots,
    Robots.of({
      document: Effect.sync(() => txtResponse(ROBOTS_TXT, absoluteUrl("/robots.txt"))).pipe(Effect.withSpan("Robots.document")),
    })
  );
}
