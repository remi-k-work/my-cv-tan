// types
import type { UnavailableDocument } from "@/lib/http/machine-documents";
import type { UnavailableMachineDocumentFallback } from "./models";

// A Twin's canonical stays on its success outcome; an unavailable document publishes only kind, location, and body
export const unavailableMachineDocument = ({ body, identity }: UnavailableMachineDocumentFallback): UnavailableDocument => ({
  kind: identity.kind,
  outcome: "unavailable",
  body,
  contentLocation: identity.contentLocation,
});
