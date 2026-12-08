import { assert, it } from "@effect/vitest";
import { escapeMd, escapeMdInline, mdAiIndexEntry, mdBody, mdBulletList, mdDocument, mdFact, mdHeading, mdLink, mdQuote } from "../format";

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

it("mdAiIndexEntry leads with its Twin, cites the canonical HTML, and encodes both destinations", () => {
  assert.strictEqual(
    mdAiIndexEntry("Role", "https://site.test/role", "https://site.test/role.md", "A *bold* summary"),
    "[Role](https://site.test/role.md): A \\*bold\\* summary [HTML](https://site.test/role)"
  );
  const entry = mdAiIndexEntry("Role", "https://site.test/role(1)", "https://site.test/role(1).md", "Summary");
  assert.include(entry, "](https://site.test/role%281%29)");
  assert.include(entry, "[HTML](https://site.test/role%281%29)");
  assert.notInclude(entry, "(1)");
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
