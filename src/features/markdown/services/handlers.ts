// services, features, and other libraries
import { documentRoute } from "@/lib/server-route";
import { Markdown } from "./markdown";

// types
import type { Effect } from "effect";
type SelectDocument = (markdown: Markdown["Service"]) => (request: Request) => Effect.Effect<Response>;

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";

const markdownRoute = (select: SelectDocument) => documentRoute((request) => Markdown.use((markdown) => select(markdown)(request)));

// Markdown twins are fixed English documents, so no visitor state needs to survive the response
export const homeHandler = markdownRoute((markdown) => markdown.page(HOME_PATH));
export const educationHandler = markdownRoute((markdown) => markdown.page(EDUCATION_PATH));
export const contactHandler = markdownRoute((markdown) => markdown.page(CONTACT_PATH));
export const experienceHandler = markdownRoute((markdown) => markdown.experience);
