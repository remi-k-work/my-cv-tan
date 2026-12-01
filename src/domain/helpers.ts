// services, features, and other libraries
import { String, pipe } from "effect";

// Collapses layout whitespace to single spaces; search snippets and single-line frontmatter facts
// publish one line, whatever indentation the authored copy used
export const inlineText = (value: string) => pipe(value, String.replace(/\s+/g, " "), String.trim);
