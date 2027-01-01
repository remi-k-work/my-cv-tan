// services, features, and other libraries
import { Predicate } from "effect";

// One predicate decides when a failed read becomes an Unavailable fallback across Surfaces
export const isRequiredDataError = Predicate.isTagged("RequiredDataError");
