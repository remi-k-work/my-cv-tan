import { assert, it } from "@effect/vitest";
// Aliased because the file also uses the native String.raw template tag, which has no Effect module equivalent
import { String, pipe } from "effect";
import { escapeMd, escapeMdInline, mdBody, mdBulletList, mdDocument, mdFact, mdHeading, mdLink, mdQuote } from "../markdown";

it("mdHeading renders one escaped line, and drops a blank one rather than leaving a stray marker", () => {
  assert.strictEqual(mdHeading(1, "Hello *world*"), "# Hello \\*world\\*");
  assert.strictEqual(mdHeading(2, "a [b](c)"), "## a \\[b\\](c)");
  assert.strictEqual(mdHeading(3, "x <y>"), "### x \\<y>");
  for (const empty of ["", " ", "\t", "\n"]) assert.strictEqual(mdHeading(1, empty), "", `a heading over ${JSON.stringify(empty)} must not render`);
  assert.strictEqual(mdHeading(2, "  padded  "), "## padded");
});

it("mdQuote renders one escaped, flattened blockquote line, and drops a blank one", () => {
  assert.strictEqual(mdQuote("> quoted"), "> \\> quoted");
  assert.strictEqual(mdQuote("plain"), "> plain");
  assert.strictEqual(mdQuote("Line one\nLine two"), "> Line one Line two");
  assert.strictEqual(mdQuote("Line one\r\n- Line two"), "> Line one - Line two");
  assert.strictEqual(mdQuote("  padded  "), "> padded");
  for (const empty of ["", " ", "\t", "\n"]) assert.strictEqual(mdQuote(empty), "", `a quote over ${JSON.stringify(empty)} must not render`);
});

it("mdDocument joins blocks with blank lines and ends with a newline", () => {
  assert.strictEqual(mdDocument(["a", "b"]), "a\n\nb\n");
  assert.strictEqual(mdDocument(["only"]), "only\n");
  assert.strictEqual(mdDocument([]), "");
  assert.strictEqual(mdDocument(["", " \n\t "]), "");
});

it("mdLink escapes its label and every character that would end or reroute its destination", () => {
  assert.strictEqual(mdLink("Evil](label", "https://x.test/a"), "[Evil\\](label](https://x.test/a)");
  assert.strictEqual(mdLink("Label", "https://x.test/a(b)"), "[Label](https://x.test/a%28b%29)");
  assert.strictEqual(mdLink("Label", "https://x.test/a b"), "[Label](https://x.test/a%20b)");
  assert.strictEqual(mdLink("Label", "https://x.test/a(b) c"), "[Label](https://x.test/a%28b%29%20c)");
  assert.strictEqual(mdLink("Label", "https://x.test/a\tb"), "[Label](https://x.test/a%20b)");
  assert.strictEqual(mdLink("Label", "https://x.test/a-b"), "[Label](https://x.test/a-b)");
  assert.strictEqual(mdLink("site", "https://example.test/?a=1&copy;=2&plain=1"), "[site](https://example.test/?a=1\\&copy;=2\\&plain=1)");
  for (const href of ["javascript:alert(1)", "data:text/html,hello", "vbscript:msgbox(1)", "/relative", "//other.test/path"]) {
    assert.strictEqual(mdLink("Unsafe *label*", href), "Unsafe \\*label\\*");
  }
  assert.strictEqual(mdLink("Secure", "HTTPS://x.test/a(b)"), "[Secure](https://x.test/a%28b%29)");
  assert.strictEqual(mdLink("Padded", " https://x.test/a "), "Padded");
});

it("mdBody drops empty and whitespace-only blocks and joins the rest with blank lines", () => {
  assert.strictEqual(mdBody(["a", "", " \n\t ", "b", "c"]), "a\n\nb\n\nc");
  assert.strictEqual(mdBody(["only"]), "only");
  assert.strictEqual(mdBody([" \n\t "]), "");
  assert.strictEqual(mdBody([]), "");
});

it("escapeMd neutralizes structure-building characters everywhere", () => {
  assert.strictEqual(escapeMd("# Hello\n\n\nWorld *bold* [link]"), "\\# Hello\n\nWorld \\*bold\\* \\[link\\]");
  assert.strictEqual(escapeMd("Title\n====="), "Title\n\\=====");
  assert.strictEqual(escapeMd("Sub\n--"), "Sub\n\\--");
});

it("escapeMdInline flattens newlines and preserves single-line structural escaping without block parsing", () => {
  for (const newline of ["\n", "\r\n", "\r"]) assert.strictEqual(escapeMdInline(`Design${newline}- Systems`), "Design - Systems");
  assert.strictEqual(escapeMdInline("  spaced   out\nvalue  "), "spaced   out value");

  const structuralCases = [
    ["# heading", "\\# heading"],
    ["- item", "\\- item"],
    ["1. item", "1\\. item"],
    ["| --- |", "| \\--- |"],
    ["_emphasis_ and intra_word", "\\_emphasis\\_ and intra_word"],
    ["~~gone~~ and ~30%~", "\\~\\~gone\\~\\~ and \\~30%\\~"],
  ] as const;
  for (const [source, expected] of structuralCases) assert.strictEqual(escapeMdInline(source), expected, source);
});

it("Markdown escaping leaves ordinary prose byte-identical", () => {
  const source = "Built ASP.NET APIs in C# for the STOP! initiative; version 1.5 shipped in 2026.";
  const paragraphs = `${source}\n\nDostarczono dwujęzyczną platformę, bez zbędnych elementów.`;

  assert.strictEqual(escapeMdInline(source), source);
  assert.strictEqual(escapeMd(paragraphs), paragraphs);
});

it("escapeMd preserves literal backslashes while escaping adjacent Markdown punctuation", () => {
  assert.strictEqual(escapeMd(String.String.raw`C:\src\test`), String.String.raw`C:\\src\\test`);
  assert.strictEqual(escapeMdInline(String.String.raw`literal \* text`), String.String.raw`literal \\\* text`);
  assert.strictEqual(escapeMdInline(String.String.raw`\![alt](url) <b>&`), String.String.raw`\\\!\[alt\](url) \<b>\&`);
});

it("escapeMd leaves markers that cannot build structure at their indentation untouched", () => {
  assert.strictEqual(escapeMd("Led the migration.\n\n    # indented heading"), "Led the migration.\n\n    # indented heading");
  assert.strictEqual(escapeMd("Signed\n    Jane Doe"), "Signed\n    Jane Doe");
  assert.strictEqual(escapeMd("para\n\t- tab indented bullet"), "para\n\t- tab indented bullet");
  assert.strictEqual(escapeMd("para\n    - lazy continuation"), "para\n    - lazy continuation");
  assert.strictEqual(escapeMd("text\n# interrupt"), "text\n\\# interrupt");
  assert.strictEqual(escapeMd("para\n\n   # heading"), "para\n\n   \\# heading");
  assert.strictEqual(escapeMd("para\n\n\t---"), "para\n\n\t---");
  assert.strictEqual(escapeMd("para\n\n    ---"), "para\n\n    ---");
  assert.strictEqual(escapeMd("para\n\n\t==="), "para\n\n\t===");
  assert.strictEqual(escapeMd("para\n\n   ---"), "para\n\n   \\---");
  assert.strictEqual(escapeMd("para\n\n\t=="), "para\n\n\t==");
  assert.strictEqual(escapeMd("| a | b |\n    | - | - |"), "| a | b |\n    | - | - |");
  assert.strictEqual(escapeMd("| a | b |\n   | - | - |"), "| a | b |\n   | \\- | - |");
});

it("escapeMd neutralizes only a real GFM delimiter row, never prose that starts with a pipe", () => {
  assert.strictEqual(escapeMd("|- item|"), "|- item|");
  assert.strictEqual(escapeMd("|- a table row that starts with a pipe"), "|- a table row that starts with a pipe");
  assert.strictEqual(escapeMd("| --- |"), "| \\--- |");
  assert.strictEqual(escapeMd(":--|--:"), ":\\--|--:");
  assert.strictEqual(escapeMd("|-|-|"), "|\\-|-|");
  assert.strictEqual(escapeMd("| a | b |\n| \t--- | --- |"), "| a | b |\n| \t\\--- | --- |");
  assert.strictEqual(escapeMd("| a | b |\n|\t--- | --- |"), "| a | b |\n|\t\\--- | --- |");
  assert.strictEqual(escapeMd("table\n\n| a | b |\n| - | - |"), "table\n\n| a | b |\n| \\- | - |");
});

it("a fact label or value cannot fabricate markup from inside a bullet", () => {
  const md = mdBulletList([mdFact("Evil]_# [", "2020")]);
  assert.strictEqual(md, "- Evil\\]\\_# \\[: 2020");
  assert.notInclude(md, "- _");
});

it("escapeMd never deletes an authored character, whatever the input carries", () => {
  const hostile = [
    "# heading",
    "> quoted",
    "- item",
    "1. ordered",
    "12) ordered",
    "---",
    "***",
    "___",
    "____",
    "_ _ _",
    "**bold** _em_ ~~gone~~",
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

  // Normalize line endings and blank-line runs identically on both surfaces, so only the escapes escapeMd adds can differ
  const normalize = (text: string) => pipe(text, String.replace(/\r\n?/g, "\n"), String.replace(/\n{3,}/g, "\n\n"), String.trim);

  for (const source of hostile) {
    const decoded = String.replace(escapeMd(source), /\\(?=[\\!"#$%&'()*+,\-./:;<=>?@[\]^_`{|}~])/g, "");
    assert.strictEqual(normalize(decoded), normalize(source));
  }
});

it("escapeMd neutralizes the image constructor, so authored data cannot fabricate one", () => {
  assert.strictEqual(escapeMd("![alt](https://evil.test/a-b.png)"), "\\!\\[alt\\](https://evil.test/a-b.png)");
  assert.strictEqual(escapeMdInline("a ![b](c) d"), "a \\!\\[b\\](c) d");
});

it("escapeMd neutralizes list markers at line end, not only before inline content", () => {
  assert.strictEqual(escapeMd("Come and see\n-"), "Come and see\n\\-");
  assert.strictEqual(escapeMd("Ordered steps\n1."), "Ordered steps\n1\\.");
  assert.strictEqual(escapeMd("Ordered steps\n12)"), "Ordered steps\n12\\)");
  assert.strictEqual(escapeMd("- item one"), "\\- item one");
  assert.strictEqual(escapeMd("1. item one"), "1\\. item one");
  assert.strictEqual(escapeMd("v1.5 draft"), "v1.5 draft");
});
