// services, features, and other libraries
import { Array, Option, Predicate, String, flow, pipe } from "effect";
import { httpUrlOption } from "./urls";

// constants
const TEXT_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\\|!(?=\[)|[`*[\]<&]/g, "\\$&"],
  [/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, "\\$&"],
  [/~(?=~)|(?<=~)~/gu, "\\~"],
  [/(?<!\\)~([^~\n]+)(?<!\\)~/g, "\\~$1\\~"],
  [/^( {0,3})([#>])/gm, "$1\\$2"],
  [/^( {0,3})([-+])(?=\s|$)/gm, "$1\\$2"],
  [/^( {0,3})(\d+)([.)])(?=\s|$)/gm, "$1$2\\$3"],
  [/^( {0,3})([-_])(?=(?:\s*\2){2,}\s*$)/gm, "$1\\$2"],
  [/^( {0,3})([-=])(?=\2*\s*$)/gm, "$1\\$2"],
  [/^(?! {4})([ \t|:]*)(-)(?=[ \t|:-]*$)/gm, "$1\\$2"],
];

const CODE_INDENT = /^(?: {4}|\t)/;

// A superset of every construct TEXT_RULES can escape; ordinary prose skips all ten regex passes
const TEXT_CANDIDATE = /[\\`*[\]<&_~]|!(?=\[)|^(?: {0,3}[#>+\-=]| {0,3}\d+[.)](?=\s|$)|[ \t|:]*-(?=[ \t|:-]*$))/;

const escapeTextLine = (line: string) => {
  if (!TEXT_CANDIDATE.test(line)) return line;

  let escaped = line;
  for (const [pattern, replacement] of TEXT_RULES) escaped = String.replace(escaped, pattern, replacement);
  return escaped;
};

const isBlank = flow(String.trim, String.isEmpty);
const nonBlank = Predicate.not(isBlank);

const escapeBlocks = (text: string) =>
  pipe(
    String.split(text, "\n"),
    Array.reduce({ inCode: false, afterBlank: true, lines: [] as ReadonlyArray<string> }, (state, line) => {
      if (isBlank(line)) {
        return { ...state, afterBlank: true, lines: Array.append(state.lines, line) };
      }

      // An indented line continues code only after a blank line or another code line; otherwise it is a lazy continuation
      const isCode = CODE_INDENT.test(line) && (state.inCode || state.afterBlank);
      return {
        ...state,
        inCode: isCode,
        afterBlank: false,
        lines: Array.append(state.lines, isCode ? line : escapeTextLine(line)),
      };
    }),
    ({ lines }) => Array.join(lines, "\n")
  );

// Escapes block-level markdown text
export const escapeMd = (text: string) =>
  pipe(text, String.replace(/\r\n?/g, "\n"), String.trimStart, escapeBlocks, String.replace(/\n{3,}/g, "\n\n"), String.trim);

const normalizeInline = (text: string) => pipe(text, String.replace(/[\r\n]+/g, " "), String.trim);

// Inline text is already one line, so it needs neither the block classifier nor blank-line normalization
export const escapeMdInline = (text: string) => escapeTextLine(normalizeInline(text));

// Normalize once before both the blank check and escaping; empty headings and quotes leave no stray marker
const prefixedInline = (prefix: string, text: string) => {
  const value = normalizeInline(text);
  return String.isEmpty(value) ? "" : `${prefix} ${escapeTextLine(value)}`;
};

export const mdHeading = (level: 1 | 2 | 3, text: string) => prefixedInline(String.repeat("#", level), text);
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

// Percent-encodes characters that would close or split a Markdown link destination
const encodeDestination = (value: string) => pipe(value, String.replaceAll("(", "%28"), String.replaceAll(")", "%29"), String.replaceAll(/\s/g, "%20"));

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

export const mdProfileLinks = (profiles: ReadonlyArray<{ readonly name: string; readonly href: string }>) =>
  Array.map(profiles, ({ name, href }) => mdLink(name, href));
