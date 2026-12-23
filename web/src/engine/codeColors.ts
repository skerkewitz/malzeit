// The colours of code (formatted-text spec, "Colours in a code block"). Each can be read on
// CODE_PAPER and on white: at least 4.5 to 1 (tests/code-colors.test.ts). The source editor uses the
// same ones, as `--code-…` in ui/global.css.

/** What a piece of code is, which gives it its colour; "plain" for all that is nothing special. */
export type CodeInk = "plain" | "keyword" | "name" | "text" | "number" | "annotation" | "comment";

export const CODE_COLORS: Readonly<Record<CodeInk, string>> = {
  plain: "#1e1e1e",
  keyword: "#7b2fbe",
  name: "#0b5394",
  text: "#23652b",
  number: "#8a1c5a",
  annotation: "#a03a00",
  comment: "#6b6b6b",
};

/** The background of a block in colours: solid, so that they look the same on every note and fill. */
export const CODE_PAPER = "#f1f3f5";
