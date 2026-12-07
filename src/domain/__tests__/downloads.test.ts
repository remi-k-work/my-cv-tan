import { assert, it } from "@effect/vitest";
import { DOWNLOADABLE_DOCUMENTS, cvPdfHref, downloadableDocument } from "@/domain/downloads";

it("each Downloadable document has a unique key in a stable published order", () => {
  const keys = DOWNLOADABLE_DOCUMENTS.map(({ key }) => key);

  assert.deepStrictEqual(keys, ["cv-en", "cv-pl", "certificates"]);
  assert.strictEqual(new Set(keys).size, keys.length);
});

it("downloadableDocument resolves every key to the document whose path it names", () => {
  for (const document of DOWNLOADABLE_DOCUMENTS) {
    assert.deepStrictEqual(downloadableDocument(document.key), document);
  }

  // The published paths stay literal, so a keyed lookup cannot silently point somewhere else
  assert.strictEqual(downloadableDocument("cv-en").path, "/my-cv.pdf");
  assert.strictEqual(downloadableDocument("cv-pl").path, "/my-cv-pl.pdf");
  assert.strictEqual(downloadableDocument("certificates").path, "/my-certificates.pdf");
});

it("the header's CV helper reads the CV paths from the keyed inventory", () => {
  assert.strictEqual(cvPdfHref("en"), "/my-cv.pdf");
  assert.strictEqual(cvPdfHref("pl"), "/my-cv-pl.pdf");
  assert.strictEqual(cvPdfHref("en"), downloadableDocument("cv-en").path);
  assert.strictEqual(cvPdfHref("pl"), downloadableDocument("cv-pl").path);
});

it("the education certificates link targets the certificates document's path by key", () => {
  // The anchor now reads this value instead of comparing the label's copy
  assert.strictEqual(downloadableDocument("certificates").path, "/my-certificates.pdf");
});
