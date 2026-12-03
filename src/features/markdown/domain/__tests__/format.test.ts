import { assert, it } from "@effect/vitest";
import { escapeMd, escapeMdInline } from "../format";
import {
  frontmatter,
  mdBody,
  mdBulletList,
  mdDocument,
  mdHeading,
  mdDocumentLinks,
  mdFact,
  mdIndexEntry,
  mdLinkedEntry,
  mdLink,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "../format";
import { homeTwin, sampleEmployment } from "@/testing/fixtures";
import { twinDocument } from "../format";
import type { Twin } from "../format";

it("mdHeading renders one level with the text escaped inline", () => {
  assert.strictEqual(mdHeading(1, "Hello *world*"), "# Hello \\*world\\*");
  assert.strictEqual(mdHeading(2, "a [b](c)"), "## a \\[b\\](c)");
  // `<` is escaped inline; `>` only escapes at a line start, so mid-text `>` stays raw
  assert.strictEqual(mdHeading(3, "x <y>"), "### x \\<y>");
});

it("mdQuote prefixes an escaped blockquote line", () => {
  // A leading `>` escapes at line start (block rule); mdQuote adds its own `> ` prefix
  assert.strictEqual(mdQuote("> quoted"), "> \\> quoted");
  assert.strictEqual(mdQuote("plain"), "> plain");
});

it("mdQuote flattens multi-line text into one quote line", () => {
  // The excerpt preserves newlines when the text fits, so a quote must flatten them itself or the
  // second line would publish as ordinary prose outside the blockquote.
  assert.strictEqual(mdQuote("Line one\nLine two"), "> Line one Line two");
  assert.strictEqual(mdQuote("Line one\r\n- Line two"), "> Line one - Line two");
});

it("a blank pull quote or heading is dropped rather than left as a stray marker", () => {
  // Both builders guard against an empty block: `> ` and `# ` render as a marker with no content,
  // which is a block a parser has to reconcile against nothing. Whitespace-only text renders the
  // same stray marker, so it counts as empty too — mdBody filters the result out of the document.
  for (const empty of ["", " ", "\t", "\n"]) {
    assert.strictEqual(mdQuote(empty), "", `a quote over ${JSON.stringify(empty)} must not render`);
    assert.strictEqual(mdHeading(1, empty), "", `a heading over ${JSON.stringify(empty)} must not render`);
  }
  // Padding around real content is still content: the escape pass trims it, the block keeps it
  assert.strictEqual(mdHeading(2, "  padded  "), "## padded");
  assert.strictEqual(mdQuote("  padded  "), "> padded");
});

it("mdBulletList prefixes each item and joins with newlines", () => {
  assert.strictEqual(mdBulletList(["a", "b"]), "- a\n- b");
  assert.strictEqual(mdBulletList([]), "");
});

it("mdTitledSection is an H2 heading followed by its body", () => {
  assert.strictEqual(mdTitledSection("Title", "body"), "## Title\n\nbody");
  // A blank body is filtered out by mdBody, leaving just the heading
  assert.strictEqual(mdTitledSection("Title", ""), "## Title");
});

it("mdDocument joins blocks with blank lines and ends with a newline", () => {
  assert.strictEqual(mdDocument(["a", "b"]), "a\n\nb\n");
  assert.strictEqual(mdDocument(["only"]), "only\n");
  assert.strictEqual(mdDocument([]), "");
  assert.strictEqual(mdDocument(["", " \n\t "]), "");
});

it("mdProfileLinks renders one explicit Markdown link per profile", () => {
  const profiles = [
    { name: "GitHub", href: "https://github.com/remi-k-work" },
    { name: "LinkedIn", href: "https://linkedin.com/in/remi-k-work" },
  ];
  const lines = mdProfileLinks(profiles);
  assert.deepStrictEqual(lines, ["[GitHub](https://github.com/remi-k-work)", "[LinkedIn](https://linkedin.com/in/remi-k-work)"]);
});

it("mdDocumentLinks makes every path absolute", () => {
  const docs = [
    { label: "CV (English)", path: "/my-cv.pdf" },
    { label: "Certificates", path: "/my-certificates.pdf" },
  ];
  const result = mdDocumentLinks(docs);
  // mdDocumentLinks returns one joined bullet-list string
  assert.strictEqual(result, "- [CV (English)](https://www.remiforge.dev/my-cv.pdf)\n- [Certificates](https://www.remiforge.dev/my-certificates.pdf)");
});

it("mdIndexEntry leads with its Markdown twin and retains the canonical citation link", () => {
  assert.strictEqual(
    mdIndexEntry("Role", "https://site.test/role", "https://site.test/role.md"),
    "[Role](https://site.test/role.md): [HTML](https://site.test/role)"
  );
  assert.strictEqual(
    mdIndexEntry("Role", "https://site.test/role", "https://site.test/role.md", "A *bold* summary"),
    "[Role](https://site.test/role.md): A \\*bold\\* summary [HTML](https://site.test/role)"
  );
});

it("mdIndexEntry treats a whitespace-only summary as no summary at all", () => {
  // A blank summary is the same as an absent one: the inline escape pass trims it to nothing, so
  // keeping it would leave a lone space between the two separators the entry publishes
  for (const blank of ["", " ", "\t", "\n", " \n\t "]) {
    assert.strictEqual(
      mdIndexEntry("Role", "https://site.test/role", "https://site.test/role.md", blank),
      "[Role](https://site.test/role.md): [HTML](https://site.test/role)",
      `a ${JSON.stringify(blank)} summary must not render`
    );
  }
});

it("mdLinkedEntry renders the linked lead with its summary or the separator alone", () => {
  // The lead ends at the separator when a citation or other follow-on will join it; the Twin's
  // experience listings always append a summary, so only mdIndexEntry exercises the bare lead.
  assert.strictEqual(mdLinkedEntry("Role", "https://site.test/role.md", "A *bold* summary"), "[Role](https://site.test/role.md): A \\*bold\\* summary");
  assert.strictEqual(mdLinkedEntry("Role", "https://site.test/role.md"), "[Role](https://site.test/role.md):");
  for (const blank of ["", " ", "\t", "\n"]) {
    assert.strictEqual(mdLinkedEntry("Role", "https://site.test/role.md", blank), "[Role](https://site.test/role.md):");
  }
});

it("mdIndexEntry encodes parens in both destinations exactly like mdLink", () => {
  // Every URL the toolkit embeds is a Markdown destination, and a raw ")" would close it early.
  // Both the retrieval link and its canonical citation go through the same destination encoder.
  const entry = mdIndexEntry("Role", "https://site.test/role(1)", "https://site.test/role(1).md");

  assert.include(entry, "](https://site.test/role%281%29)");
  assert.include(entry, "[HTML](https://site.test/role%281%29)");
  assert.notInclude(entry, "(1)");
});

it("mdLink escapes the label and percent-encodes parens in the href", () => {
  assert.strictEqual(mdLink("Evil](label", "https://x.test/a"), "[Evil\\](label](https://x.test/a)");
  assert.strictEqual(mdLink("Label", "https://x.test/a(b)"), "[Label](https://x.test/a%28b%29)");
});

it("mdLink keeps a raw destination intact by encoding the whitespace that would end it early", () => {
  // A raw Markdown destination ends at the first whitespace character, which is legal inside a URL.
  // The href a caller hands over can carry one — it is authored content wherever it is not
  // site-derived — so the destination encoder closes the gap the paren encoding already covered,
  // and every embedded destination takes both.
  assert.strictEqual(mdLink("Label", "https://x.test/a b"), "[Label](https://x.test/a%20b)");
  assert.strictEqual(mdLink("Label", "https://x.test/a(b) c"), "[Label](https://x.test/a%28b%29%20c)");
  // The paren encoding is unchanged on its own, and a tab is as terminating as a space
  assert.strictEqual(mdLink("Label", "https://x.test/a\tb"), "[Label](https://x.test/a%20b)");
  // A destination with neither character is byte-identical to the input
  assert.strictEqual(mdLink("Label", "https://x.test/a-b"), "[Label](https://x.test/a-b)");
});

it("mdLink escapes ampersands in a destination so Markdown cannot decode entities", () => {
  // An entity reference inside a destination changes the URL a parser resolves, so every "&" the
  // caller authored has to be neutralized rather than passed through as Markdown syntax.
  assert.strictEqual(mdLink("site", "https://example.test/?a=1&copy;=2&plain=1"), "[site](https://example.test/?a=1\\&copy;=2\\&plain=1)");
});

it("mdLink publishes only absolute HTTP(S) destinations and degrades unsafe input to text", () => {
  for (const href of ["javascript:alert(1)", "data:text/html,hello", "vbscript:msgbox(1)", "/relative", "//other.test/path"]) {
    assert.strictEqual(mdLink("Unsafe *label*", href), "Unsafe \\*label\\*");
  }

  assert.strictEqual(mdLink("Secure", "HTTPS://x.test/a(b)"), "[Secure](https://x.test/a%28b%29)");
  // Padding must not be preserved as a bogus percent-encoded host or scheme
  assert.strictEqual(mdLink("Padded", " https://x.test/a "), "Padded");
});

it("mdBody drops empty and whitespace-only blocks and joins the rest with blank lines", () => {
  assert.strictEqual(mdBody(["a", "", " \n\t ", "b", "c"]), "a\n\nb\n\nc");
  assert.strictEqual(mdBody(["only"]), "only");
  assert.strictEqual(mdBody([" \n\t "]), "");
  assert.strictEqual(mdBody([]), "");
});

it("frontmatter emits a delimited block with JSON-quoted values", () => {
  const block = frontmatter({ title: "Hello", canonical: "https://www.remiforge.dev/sample-role" });
  assert.strictEqual(block, '---\ntitle: "Hello"\ncanonical: "https://www.remiforge.dev/sample-role"\n---');
});

it("frontmatter escapes YAML-unsafe control characters that JSON.stringify leaves raw", () => {
  const block = frontmatter({ title: "bel\u007f c1\u0085 ls\u2028 ps\u2029" });
  assert.notInclude(block, "\u007f");
  assert.notInclude(block, "\u0085");
  assert.notInclude(block, "\u2028");
  assert.notInclude(block, "\u2029");
  assert.include(block, `title: "bel\\u007f c1\\u0085 ls\\u2028 ps\\u2029"`);
});

it("escapeMd neutralizes structure-building characters everywhere", () => {
  assert.strictEqual(escapeMd("# Hello\n\n\nWorld *bold* [link]"), "\\# Hello\n\nWorld \\*bold\\* \\[link\\]");
  assert.strictEqual(escapeMd("Title\n====="), "Title\n\\=====");
  assert.strictEqual(escapeMd("Sub\n--"), "Sub\n\\--");
});

it("escapeMdInline flattens newlines before escaping", () => {
  assert.strictEqual(escapeMdInline("Design\n- Systems"), "Design - Systems");
  assert.strictEqual(escapeMdInline("Design\r\n- Systems"), "Design - Systems");
  assert.strictEqual(escapeMdInline("Design\r- Systems"), "Design - Systems");
  assert.strictEqual(escapeMdInline("  spaced   out\nvalue  "), "spaced   out value");
});

it("escapeMd preserves literal backslashes while escaping adjacent Markdown punctuation", () => {
  assert.strictEqual(escapeMd(String.raw`C:\src\test`), String.raw`C:\\src\\test`);
  assert.strictEqual(escapeMdInline(String.raw`literal \* text`), String.raw`literal \\\* text`);
});

it("escapeMd leaves markers that cannot build structure at their indentation untouched", () => {
  // Four spaces — or a tab — open an indented code block, where a backslash is content rather than
  // an escape: neutralising the marker there prints a stray "\" the author never wrote. The
  // regression-guards invariant (only ever add a backslash) cuts both ways.
  assert.strictEqual(escapeMd("Led the migration.\n\n    # indented heading"), "Led the migration.\n\n    # indented heading");
  assert.strictEqual(escapeMd("Signed\n    Jane Doe"), "Signed\n    Jane Doe");
  assert.strictEqual(escapeMd("para\n\t- tab indented bullet"), "para\n\t- tab indented bullet");
  assert.strictEqual(escapeMd("para\n    - lazy continuation"), "para\n    - lazy continuation");
  // A lazy continuation line is still paragraph text, and an inner line a strikethrough needs no run
  assert.strictEqual(escapeMd("text\n# interrupt"), "text\n\\# interrupt");
  // Three spaces is the most a real ATX heading may carry, so it stays neutralised
  assert.strictEqual(escapeMd("para\n\n   # heading"), "para\n\n   \\# heading");
  // The thematic-break and setext rules carry the same bound: an indented code block's content is
  // not structure, so its rows come back exactly as authored rather than one backslash heavier
  assert.strictEqual(escapeMd("para\n\n\t---"), "para\n\n\t---");
  assert.strictEqual(escapeMd("para\n\n    ---"), "para\n\n    ---");
  assert.strictEqual(escapeMd("para\n\n\t==="), "para\n\n\t===");
  assert.strictEqual(escapeMd("para\n\n   ---"), "para\n\n   \\---");
  assert.strictEqual(escapeMd("para\n\n\t=="), "para\n\n\t==");
  // A delimiter row is the same: at most three spaces of indent claims it, four leaves it literal
  assert.strictEqual(escapeMd("| a | b |\n    | - | - |"), "| a | b |\n    | - | - |");
  assert.strictEqual(escapeMd("| a | b |\n   | - | - |"), "| a | b |\n   | \\- | - |");
});

it("escapeMd neutralizes only a real GFM delimiter row, never prose that starts with a pipe", () => {
  // The pipe is prose punctuation ("the ratio A | B mattered"), so the row is what gets escaped;
  // requiring the whole line to be dashes, colons and pipes keeps a pipe-leading sentence intact.
  assert.strictEqual(escapeMd("|- item|"), "|- item|");
  assert.strictEqual(escapeMd("|- a table row that starts with a pipe"), "|- a table row that starts with a pipe");
  // A genuine delimiter row still loses its leading cell, in every spelling
  assert.strictEqual(escapeMd("| --- |"), "| \\--- |");
  assert.strictEqual(escapeMd(":--|--:"), ":\\--|--:");
  assert.strictEqual(escapeMd("|-|-|"), "|\\-|-|");
  assert.strictEqual(escapeMd("| a | b |\n| \t--- | --- |"), "| a | b |\n| \t\\--- | --- |");
  assert.strictEqual(escapeMd("| a | b |\n|\t--- | --- |"), "| a | b |\n|\t\\--- | --- |");
  assert.strictEqual(escapeMd("table\n\n| a | b |\n| - | - |"), "table\n\n| a | b |\n| \\- | - |");
});

it("a fact label or value cannot fabricate markup from inside a bullet", () => {
  // Every `Label: value` line runs through mdFact, so the label and the content value are the two
  // halves that must both stay inline text: an unescaped "]" would close a link label early and
  // hand a parser structure the site never authored
  const md = mdBulletList([mdFact("Evil]_# [", "2020")]);

  // The brackets that could close a link label, and the emphasis marker that could open a span,
  // are both neutralized — while the bullet stays one bullet
  assert.strictEqual(md, "- Evil\\]\\_# \\[: 2020");
  // The emphasis marker is escaped too, so a label cannot open a span the document never closes
  assert.notInclude(md, "- _");
});

it("experience twin links percent-encode parentheses that would otherwise close a Markdown destination", () => {
  // encodeURIComponent leaves "(" and ")" raw, but Markdown reads ")" as the end of a link
  // destination, so every slug-derived path is percent-encoded before it is embedded.
  const experience = { ...sampleEmployment, slug: "role (senior)" };
  const home = homeTwin([experience]);
  assert.include(home, "(https://www.remiforge.dev/role%20%28senior%29.md)");
});

// --- The escaping properties the specific cases above pin down ---

// Sequentially decodes escape sequences left-to-right to verify round-trip fidelity.
const decodeEscapes = (markdown: string) => {
  const escapable = /[\\!"#$%&'()*+,\-./:;<=>?@[\]^_`{|}~]/;
  let decoded = "";

  for (let index = 0; index < markdown.length; index++) {
    if (markdown[index] === "\\" && escapable.test(markdown[index + 1] ?? "")) index++;
    decoded += markdown[index];
  }

  return decoded;
};

it("escapeMd never deletes an authored character, whatever the input carries", () => {
  const hostile = [
    "# heading",
    "> quoted",
    "- item",
    "1. ordered",
    "12) ordered",
    "---",
    "***",
    "Sub\n--",
    "Sub\n===",
    "~~~",
    "~~~~",
    "~~~~~~",
    "_em_",
    "__strong__",
    "intra_word_stays",
    "![alt](url)",
    "[link](url)",
    "`code`",
    "<div>raw</div>",
    "a | b",
    "| a | b |\n|---|---|\n1 | 2",
    ":--|--:",
    "| --- |",
    "|- item|",
    "literal \\ backslash",
    "C:\\src\\test",
    "financed by the EU initiative “STOP Exclusion!”",
    "ASP.NET and C#",
    ")> line continuation",
    "v1.5 draft",
    "roughly ~30% of the time",
    "plain = math",
    "\r\nCRLF line",
  ];

  for (const source of hostile) {
    // Stripping backslashes before punctuation restores authored characters without losses.
    const decoded = escapeMd(source).replace(/\\(?=[\\!"#$%&'()*+,\-./:;<=>?@[\]^_`{|}~])/g, "");
    assert.strictEqual(
      decoded
        .replace(/\r\n?/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim(),
      source
        .replace(/\r\n?/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    );
  }
});

it("escapeMd renders every authored character back, with no stray backslash of its own", () => {
  for (const source of ["___", "____", "_ _ _", "literal \\ backslash", "\\_x\\_", "**bold** _em_ ~~gone~~", "roughly ~30% of the time", "C:\\src\\test"]) {
    assert.strictEqual(decodeEscapes(escapeMd(source)), source);
  }
});

it("escapeMdInline always renders one line, so a value cannot become structure below its label", () => {
  for (const source of ["a\nb", "a\n\n\n\nb", "- x\n- y", "# h\n> q", "a\r\n- b"]) {
    const escaped = escapeMdInline(source);
    assert.notInclude(escaped, "\n");
    assert.notInclude(escaped, "\r");
  }
});

it("escapeMd neutralizes the image constructor, so authored data cannot fabricate one", () => {
  // The "!" rule reads the raw author text and therefore has to run before the bracket rule: once
  // that rule has written "\[" the lookahead no longer matches, and the "!" would never be escaped
  assert.strictEqual(escapeMd("![alt](https://evil.test/a-b.png)"), "\\!\\[alt\\](https://evil.test/a-b.png)");
  // An image marker inside prose is neutralized the same way
  assert.strictEqual(escapeMdInline("a ![b](c) d"), "a \\!\\[b\\](c) d");
});

it("escapeMd neutralizes list markers at line end, not only before inline content", () => {
  // A bare marker opens an empty list item in CommonMark, so trailing markers are structure too
  assert.strictEqual(escapeMd("Come and see\n-"), "Come and see\n\\-");
  assert.strictEqual(escapeMd("Ordered steps\n1."), "Ordered steps\n1\\.");
  assert.strictEqual(escapeMd("Ordered steps\n12)"), "Ordered steps\n12\\)");
  // The inline case keeps working: the marker binds at the line start either way
  assert.strictEqual(escapeMd("- item one"), "\\- item one");
  // An ordered marker escapes at its trailing punctuation, never at the digit: a digit is not
  // ASCII punctuation, so "\1." would print a literal backslash instead of the authored text
  assert.strictEqual(escapeMd("1. item one"), "1\\. item one");
  // A number followed by inline content is prose, not a marker: only "." / ")" + space-or-EOL binds
  assert.strictEqual(escapeMd("v1.5 draft"), "v1.5 draft");
});

it("a twin's frontmatter block is delimited, so a value cannot forge a second block", () => {
  const twin: Twin = { facts: { title: "a\n---\nb", description: "---" }, body: "body" };
  const document = twinDocument(twin);

  assert.strictEqual((document.match(/^---$/gm) ?? []).length, 2);
  assert.include(document, `title: "a\\n---\\nb"`);
});
