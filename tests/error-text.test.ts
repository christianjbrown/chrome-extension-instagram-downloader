// An error's own text can end up in front of a person, so only the files that
// are known to keep it from them may read it. Anything new shows a sentence
// from shared/plainWords instead.
const READERS = [
  // Recognise Chrome's and Instagram's own wording, and show none of it.
  "content/errors.ts",
  "page/refusalDetector.ts",
  // Shows the message of a UserFacingError only.
  "shared/plainWords.ts",
  "shared/errorMessage.ts",
];

const READS_ERROR_TEXT = /errorMessage\(|\b(?:error|cause)\.message\b/;

const sources = import.meta.glob("../src/**/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("an error's own text", () => {
  it("is read only where it is kept from the person", () => {
    const readers = Object.entries(sources)
      .filter(([, text]) => READS_ERROR_TEXT.test(text))
      .map(([path]) => path.replace("../src/", ""));

    expect(new Set(readers)).toEqual(new Set(READERS));
  });
});
