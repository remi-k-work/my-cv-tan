// Pure helpers whose vocabulary belongs to the domain rather than to any one feature. A helper
// lives here only when two features read it and its name means the same thing to both.

// services, features, and other libraries
import { String, pipe } from "effect";

// Collapses layout whitespace to single spaces. Search snippets and single-line frontmatter facts
// publish one line, whatever indentation the authored copy used.
export const inlineText = (value: string) => pipe(value, String.replace(/\s+/g, " "), String.trim);