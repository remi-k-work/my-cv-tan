// The Markdown emission vocabulary: escaping authored text so it cannot build structure, and
// every construct a twin or discovery document serializes through

// services, features, and other libraries
import { Array, Option, Predicate, Record, String, flow, pipe } from "effect";
import { absoluteUrl, encodeDestination, httpUrlOption } from "@/domain/urls";

// types
import type { MarkdownTwin } from "./models";

// constants
const FRONTMATTER_DELIMITER = "---";

// Escapes DEL, C1 controls, and Unicode line separators for YAML double-quoted scalars
const YAML_UNSAFE_CHARACTERS = /[\u007f-\u009f\u2028\u2029]/g;

const INLINE_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/!(?=\[)/g, "\\!"],
  [/([`*[\]<&])/g, "\\$1"],
];

// Block constructs binding within 0-3 leading spaces
const BLOCK_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^( {0,3})([#>])/gm, "$1\\$2"],
  [/^( {0,3})([-+])(?=\s|$)/gm, "$1\\$2"],
  [/^( {0,3})(\d+)([.)])(?=\s|$)/gm, "$1$2\\$3"],
  [/^( {0,3})([-_])(?=(?:\s*\2){2,}\s*$)/gm, "$1\\$2"],
  [/^( {0,3})([-=])(?=\2*\s*$)/gm, "$1\\$2"],
  [/^(?! {4})([ \t|:]*)(-)(?=[ \t|:-]*$)/gm, "$1\\$2"],
];

// Escape multi-character runs first, then paired single tildes; lone tildes remain prose
const EMPHASIS_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, "\\$&"],
  [/~(?=~)|(?<=~)~/gu, "\\~"],
  [/(?<!\\)~([^~\n]+)(?<!\\)~/g, "\\~$1\\~"],
];

// Backslashes are literal in indented code, so text escaping runs only outside code blocks
const TEXT_RULES: ReadonlyArray<readonly [RegExp, string]> = [[/\\/g, "\\\\"], ...INLINE_RULES, ...EMPHASIS_RULES, ...BLOCK_RULES];
const BLANK_LINE_RULE: readonly [RegExp, string] = [/\n{3,}/g, "\n\n"];
const CODE_INDENT = /^(?: {4}|\t)/;

const escapeTextLine = (line: string) =>
  Array.reduce(TEXT_RULES, line, (escaped, [pattern, replacement]) => pipe(escaped, String.replace(pattern, replacement)));

const escapeBlocks = (text: string) => {
  const [, lines] = Array.mapAccum(String.split(text, "\n"), { inCode: false, afterBlank: true }, ({ inCode, afterBlank }, line) => {
    if (String.isEmpty(String.trim(line))) return [{ inCode, afterBlank: true }, line];

    // An indented line continues code only after a blank line or another code line; otherwise it is a lazy continuation
    const isCode = CODE_INDENT.test(line) && (inCode || afterBlank);
    return [{ inCode: isCode, afterBlank: false }, isCode ? line : escapeTextLine(line)];
  });
  return Array.join(lines, "\n");
};

// Escapes block-level markdown text
export const escapeMd = (text: string) =>
  pipe(text, String.replace(/\r\n?/g, "\n"), String.trimStart, escapeBlocks, String.replace(BLANK_LINE_RULE[0], BLANK_LINE_RULE[1]), String.trim);

// Escapes inline markdown text, collapsing newlines into spaces
export const escapeMdInline = (text: string) => escapeMd(pipe(text, String.replace(/[\r\n]+/g, " ")));

const isBlank = flow(String.trim, String.isEmpty);
const nonBlank = Predicate.not(isBlank);

// JSON quoting leaves these characters literal, so escape them for YAML double-quoted scalars
const yamlValue = (value: string) =>
  JSON.stringify(value).replace(YAML_UNSAFE_CHARACTERS, (char) => `\\u${pipe(char.charCodeAt(0).toString(16), String.padStart(4, "0"))}`);

const yamlFields = (fields: Readonly<Record<string, string>>) =>
  pipe(
    Record.toEntries(fields),
    Array.map(([key, value]) => `${key}: ${yamlValue(value)}`),
    Array.join("\n")
  );

export const frontmatter = (fields: Readonly<Record<string, string>>) => Array.join([FRONTMATTER_DELIMITER, yamlFields(fields), FRONTMATTER_DELIMITER], "\n");
export const twinDocument = ({ facts, body }: MarkdownTwin) => mdDocument([frontmatter(facts), body]);

// Shared inline prefix formatter: drops blank values so headings and blockquotes never emit stray markers
const prefixedInline = (prefix: string, text: string) =>
  pipe(
    text,
    Option.liftPredicate(nonBlank),
    Option.map((value) => `${prefix} ${escapeMdInline(value)}`),
    Option.getOrElse(() => "")
  );

export const mdHeading = (level: 1 | 2 | 3, text: string) => prefixedInline(pipe("#", String.repeat(level)), text);
export const mdQuote = (text: string) => prefixedInline(">", text);

export const mdBulletList = (items: ReadonlyArray<string>) =>
  pipe(
    items,
    Array.map((item) => `- ${item}`),
    Array.join("\n")
  );
export const mdFact = (label: string, value: string) => `${escapeMdInline(label)}: ${escapeMdInline(value)}`;
export const mdBody = (blocks: ReadonlyArray<string>) => pipe(blocks, Array.filter(nonBlank), Array.join("\n\n"));
export const mdTitledSection = (title: string, body: string) => mdBody([mdHeading(2, title), body]);
export const mdDocument = (blocks: ReadonlyArray<string>) => {
  const body = mdBody(blocks);
  // An empty block list is an empty representation, not a document containing one blank line
  return String.isEmpty(body) ? "" : `${body}\n`;
};
export const MD_EMPTY_MARKER = `_${escapeMdInline("No entries.")}_`;

export const mdLink = (label: string, href: string) =>
  pipe(
    // Encode before parsing so whitespace cannot be silently removed or terminate the destination
    encodeDestination(href),
    httpUrlOption,
    // Backslash-escape ampersands so Markdown cannot decode entity references inside the URL
    Option.map(String.replaceAll("&", "\\&")),
    Option.match({
      // Unsafe or relative destinations remain readable text instead of becoming active links
      onNone: () => escapeMdInline(label),
      onSome: (url) => `[${escapeMdInline(label)}](${url})`,
    })
  );
export const mdIndexEntry = (label: string, canonical: string, markdownUrl: string, summary?: string) => {
  const summaryPrefix = pipe(
    Option.fromUndefinedOr(summary),
    Option.filter(nonBlank),
    Option.map((value) => `${escapeMdInline(value)} `),
    Option.getOrElse(() => "")
  );

  // llms.txt retrieval links lead to Markdown; the canonical HTML URL remains the citation source
  return `${mdLink(label, markdownUrl)}: ${summaryPrefix}${mdLink("HTML", canonical)}`;
};

export const mdDocumentLinks = (documents: ReadonlyArray<{ readonly label: string; readonly href: string }>) =>
  mdBulletList(Array.map(documents, ({ label, href }) => mdLink(label, absoluteUrl(href))));

// Explicit links keep profile citations actionable without relying on optional bare-URL autolinking
export const mdProfileLinks = (profiles: ReadonlyArray<{ readonly name: string; readonly href: string }>) =>
  Array.map(profiles, ({ name, href }) => mdLink(name, href));
