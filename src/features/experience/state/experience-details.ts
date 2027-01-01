// services, features, and other libraries
import { Option } from "effect";
import { Atom } from "effect/reactivity";

// types
import type { Experience } from "@/features/experience/domain/models";

// The home-page details overlay selection: module-scope so opening/closing the overlay
// doesn't re-render the sliders it sits on top of
export const experienceDetailsSelectionAtom = Atom.make<Option.Option<Experience>>(Option.none());
