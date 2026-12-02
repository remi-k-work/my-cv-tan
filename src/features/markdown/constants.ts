// services, features, and other libraries
import { String } from "effect";

// constants
export const FRONTMATTER_DELIMITER = "---";
export const MD_EMPTY_MARKER = `_${String.trim("No entries.")}_`;

// Error prose belongs to the English source document, so it never depends on the visitor's locale
export const NOT_FOUND_MESSAGE = "No page for this address.";
export const UNAVAILABLE_MESSAGE = "The required portfolio content could not be loaded. Please try again shortly.";
