import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown } from "../src/engine/markdown";

describe("parseInline", () => {
  it("reads bold, italic, strikethrough and code", () => {
    expect(parseInline("a **b** *c* ~~d~~ `e`")).toEqual([
      { text: "a " },
      { text: "b", bold: true },
      { text: " " },
      { text: "c", italic: true },
      { text: " " },
      { text: "d", strike: true },
      { text: " " },
      { text: "e", code: true },
    ]);
  });

  it("reads underscores like stars", () => {
    expect(parseInline("__b__ _i_")).toEqual([{ text: "b", bold: true }, { text: " " }, { text: "i", italic: true }]);
  });

  it("leaves underscores inside words as typed", () => {
    expect(parseInline("snake_case_name")).toEqual([{ text: "snake_case_name" }]);
  });

  it("leaves unclosed marks as typed", () => {
    expect(parseInline("**open")).toEqual([{ text: "**open" }]);
    expect(parseInline("a * b")).toEqual([{ text: "a * b" }]);
    expect(parseInline("`code")).toEqual([{ text: "`code" }]);
    expect(parseInline("~~gone")).toEqual([{ text: "~~gone" }]);
    expect(parseInline("2 * 3 * 4")).toEqual([{ text: "2 * 3 * 4" }]);
  });

  it("closes a mark only after something other than a space", () => {
    expect(parseInline("*a *")).toEqual([{ text: "*a *" }]);
  });

  it("reads one star left over beside a closed pair", () => {
    expect(parseInline("**a*")).toEqual([{ text: "*" }, { text: "a", italic: true }]);
  });

  it("nests italic in bold and bold in italic", () => {
    expect(parseInline("**bold *both* bold**")).toEqual([
      { text: "bold ", bold: true },
      { text: "both", bold: true, italic: true },
      { text: " bold", bold: true },
    ]);
    expect(parseInline("*it **both** it*")).toEqual([
      { text: "it ", italic: true },
      { text: "both", bold: true, italic: true },
      { text: " it", italic: true },
    ]);
  });

  it("reads three stars as bold and italic", () => {
    expect(parseInline("***both***")).toEqual([{ text: "both", bold: true, italic: true }]);
    expect(parseInline("**bold *both***")).toEqual([
      { text: "bold ", bold: true },
      { text: "both", bold: true, italic: true },
    ]);
    expect(parseInline("***both** it*")).toEqual([
      { text: "both", bold: true, italic: true },
      { text: " it", italic: true },
    ]);
  });

  it("keeps marks inside inline code as typed", () => {
    expect(parseInline("`**not bold**`")).toEqual([{ text: "**not bold**", code: true }]);
    expect(parseInline("**a `b**` c**")).toEqual([
      { text: "a ", bold: true },
      { text: "b**", bold: true, code: true },
      { text: " c", bold: true },
    ]);
  });

  it("closes code with as many backticks as opened it", () => {
    expect(parseInline("``a ` b``")).toEqual([{ text: "a ` b", code: true }]);
    expect(parseInline("`` `x` ``")).toEqual([{ text: "`x`", code: true }]);
  });

  it("takes a mark after a backslash as typed", () => {
    expect(parseInline("\\*not\\*")).toEqual([{ text: "*not*" }]);
    expect(parseInline("a\\b")).toEqual([{ text: "a\\b" }]);
  });

  it("reads a long line of unclosed marks quickly", () => {
    const text = "*a _b ~~c ".repeat(200) + "`d";
    const started = performance.now();
    expect(parseInline(text)).toEqual([{ text }]);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe("parseMarkdown", () => {
  it("keeps each typed line as a line of its own", () => {
    expect(parseMarkdown("one\ntwo\n\nthree").blocks).toEqual([
      { kind: "paragraph", line: 0, spans: [{ text: "one" }] },
      { kind: "paragraph", line: 1, spans: [{ text: "two" }] },
      { kind: "paragraph", line: 2, spans: [] },
      { kind: "paragraph", line: 3, spans: [{ text: "three" }] },
    ]);
  });

  it("reads headings, with closing hashes dropped", () => {
    expect(parseMarkdown("# Title\n### Small ##\n#nospace").blocks).toEqual([
      { kind: "heading", line: 0, level: 1, spans: [{ text: "Title" }] },
      { kind: "heading", line: 1, level: 3, spans: [{ text: "Small" }] },
      { kind: "paragraph", line: 2, spans: [{ text: "#nospace" }] },
    ]);
  });

  it("reads bullets, numbers and checkboxes", () => {
    expect(parseMarkdown("- a\n* b\n3. c\n4) d\n- [ ] e\n- [x] f\n+ [X] g").blocks).toEqual([
      { kind: "item", line: 0, depth: 0, marker: { kind: "bullet" }, spans: [{ text: "a" }] },
      { kind: "item", line: 1, depth: 0, marker: { kind: "bullet" }, spans: [{ text: "b" }] },
      { kind: "item", line: 2, depth: 0, marker: { kind: "number", label: "3." }, spans: [{ text: "c" }] },
      { kind: "item", line: 3, depth: 0, marker: { kind: "number", label: "4)" }, spans: [{ text: "d" }] },
      { kind: "item", line: 4, depth: 0, marker: { kind: "check", checked: false }, spans: [{ text: "e" }] },
      { kind: "item", line: 5, depth: 0, marker: { kind: "check", checked: true }, spans: [{ text: "f" }] },
      { kind: "item", line: 6, depth: 0, marker: { kind: "check", checked: true }, spans: [{ text: "g" }] },
    ]);
  });

  it("does not take a dash without a space for a bullet", () => {
    expect(parseMarkdown("-5 degrees\n**bold**").blocks).toEqual([
      { kind: "paragraph", line: 0, spans: [{ text: "-5 degrees" }] },
      { kind: "paragraph", line: 1, spans: [{ text: "bold", bold: true }] },
    ]);
  });

  it("finds the depth of nested items from their indents", () => {
    const depths = (text: string) => parseMarkdown(text).blocks.map((b) => (b.kind === "item" ? b.depth : -1));
    expect(depths("- a\n  - b\n    - c\n  - d\n- e")).toEqual([0, 1, 2, 1, 0]);
    expect(depths("- a\n    - b\n    - c\n- d")).toEqual([0, 1, 1, 0]);
    expect(depths("- a\n\t- b")).toEqual([0, 1]);
    // An indent between two levels belongs to the deeper one it is not shallower than.
    expect(depths("- a\n    - b\n  - c")).toEqual([0, 1, 1]);
    // A line that is no item ends the list.
    expect(depths("- a\n  - b\ntext\n  - c")).toEqual([0, 1, -1, 0]);
  });

  it("reads marks inside list items and headings", () => {
    expect(parseMarkdown("- [ ] **ship** it\n## *soon*").blocks).toEqual([
      { kind: "item", line: 0, depth: 0, marker: { kind: "check", checked: false }, spans: [{ text: "ship", bold: true }, { text: " it" }] },
      { kind: "heading", line: 1, level: 2, spans: [{ text: "soon", italic: true }] },
    ]);
  });
});
