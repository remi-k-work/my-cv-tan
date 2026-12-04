// services, features, and other libraries
import { Array, Option, Predicate, String, flow, pipe } from "effect";
import { absoluteUrl, encodeDestination, httpUrlOption } from "@/domain/urls";

// Backslashes are literal in indented code, so text escaping runs only outside code blocks
const TEXT_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\\/g, "\\\\"],
  [/!(?=\[)/g, "\\!"],
  [/([`*[\]<&])/g, "\\$1"],
  // Escape multi-character runs first, then paired single tildes; lone tildes remain prose
  [/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, "\\$&"],
  [/~(?=~)|(?<=~)~/gu, "\\~"],
  [/(?<!\\)~([^~\n]+)(?<!\\)~/g, "\\~$1\\~"],
  // Block constructs binding within 0-3 leading spaces
  [/^( {0,3})([#>])/gm, "$1\\$2"],
  [/^( {0,3})([-+])(?=\s|$)/gm, "$1\\$2"],
  [/^( {0,3})(\d+)([.)])(?=\s|$)/gm, "$1$2\\$3"],
  [/^( {0,3})([-_])(?=(?:\s*\2){2,}\s*$)/gm, "$1\\$2"],
  [/^( {0,3})([-=])(?=\2*\s*$)/gm, "$1\\$2"],
  [/^(?! {4})([ \t|:]*)(-)(?=[ \t|:-]*$)/gm, "$1\\$2"],
];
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
  pipe(text, String.replace(/\r\n?/g, "\n"), String.trimStart, escapeBlocks, String.replace(/\n{3,}/g, "\n\n"), String.trim);

// Escapes inline markdown text, collapsing newlines into spaces
export const escapeMdInline = (text: string) => escapeMd(pipe(text, String.replace(/[\r\n]+/g, " ")));

const isBlank = flow(String.trim, String.isEmpty);
const nonBlank = Predicate.not(isBlank);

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
  return String.isEmpty(body) ? "" : `${body}\n`;
};

export const mdLink = (label: string, href: string) =>
  pipe(
    encodeDestination(href),
    httpUrlOption,
    Option.map(String.replaceAll("&", "\\&")),
    Option.match({
      onNone: () => escapeMdInline(label),
      onSome: (url) => `[${escapeMdInline(label)}](${url})`,
    })
  );

// The linked lead of a file-list entry: the link, the separator, and the escaped summary
export const mdLinkedEntry = (label: string, markdownUrl: string, summary: string) => `${mdLink(label, markdownUrl)}: ${escapeMdInline(summary)}`;

export const mdAiIndexEntry = (label: string, canonical: string, markdownUrl: string, summary: string) => {
  // llms.txt retrieval links lead to Markdown; the canonical HTML URL remains the citation source
  return `${mdLinkedEntry(label, markdownUrl, summary)} ${mdLink("HTML", canonical)}`;
};

export const mdDownloadLinks = (documents: ReadonlyArray<{ readonly label: string; readonly path: string }>) =>
  mdBulletList(Array.map(documents, ({ label, path }) => mdLink(label, absoluteUrl(path))));

export const mdProfileLinks = (profiles: ReadonlyArray<{ readonly name: string; readonly href: string }>) =>
  Array.map(profiles, ({ name, href }) => mdLink(name, href));
