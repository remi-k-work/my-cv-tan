// services, features, and other libraries
import { twinBaseFacts } from "./models";
import { mdBody, mdDocument, mdHeading } from "./format";
import { escapeMd } from "./escape";

// constants
import { NOT_FOUND_COPY } from "@/domain/site";
import { DEAD_END_ESCAPE_LINE } from "./twin-nav";

// Error prose belongs to the English source document, so it never depends on the visitor's locale
// One message per state keeps the 404 and 503 documents the same shape: a heading, the message,
// and the same dead-end escape back into the site
const NOT_FOUND_MESSAGE = "No page for this address.";
const UNAVAILABLE_MESSAGE = "The required portfolio content could not be loaded. Please try again shortly.";

// The English twin publishes the English source, not a reader's translation
const NOT_FOUND_TITLE = NOT_FOUND_COPY.title;

export const NOT_FOUND_TWIN = {
  facts: twinBaseFacts(NOT_FOUND_TITLE, NOT_FOUND_MESSAGE),
  body: mdBody([mdHeading(1, NOT_FOUND_TITLE), NOT_FOUND_MESSAGE, DEAD_END_ESCAPE_LINE]),
};

export const UNAVAILABLE_MARKDOWN_BODY = mdDocument([mdHeading(1, "Content temporarily unavailable"), escapeMd(UNAVAILABLE_MESSAGE), DEAD_END_ESCAPE_LINE]);
