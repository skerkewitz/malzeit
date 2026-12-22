import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../src/engine/markdown";
import { checkAt, layoutRich, linkAt, type RichLayout } from "../src/engine/richText";
import { LINE_HEIGHT, type Measure } from "../src/engine/text";

// Every character is half as wide as the font size, bold ones a little wider.
const measure: Measure = (line, size, style) => line.length * size * (style?.bold ? 0.6 : 0.5);

const layout = (text: string, w = 50, size = 10): RichLayout => layoutRich(parseMarkdown(text), w, 1000, size, "grow", measure);
const texts = (l: RichLayout) => l.lines.map((line) => line.runs.map((r) => r.text).join(""));

describe("layoutRich", () => {
  it("wraps at spaces across runs of different styles", () => {
    // 10 plain characters per line at size 10 in a width of 50.
    const l = layout("one **two** three four");
    expect(texts(l)).toEqual(["one two", "three four"]);
    expect(l.lines[0].runs.map((r) => [r.text, r.x, !!r.font.bold])).toEqual([
      ["one ", 0, false],
      ["two", 20, true],
    ]);
  });

  it("keeps a word that changes style inside together", () => {
    expect(texts(layout("aaaaaa **bo**ld"))).toEqual(["aaaaaa", "bold"]);
  });

  it("breaks a word longer than a line between characters", () => {
    expect(texts(layout("abcdefghijklmnopqrstuvw x"))).toEqual(["abcdefghij", "klmnopqrst", "uvw x"]);
  });

  it("makes headings larger and bold, and their lines taller", () => {
    const l = layout("# Hi\nbody", 200);
    expect(l.lines[0].size).toBe(16);
    expect(l.lines[0].runs[0].font.bold).toBe(true);
    expect(l.lines[1].top).toBeCloseTo(16 * LINE_HEIGHT);
    expect(l.height).toBeCloseTo((16 + 10) * LINE_HEIGHT);
  });

  it("indents list items, deeper levels further, with the marker before the first line only", () => {
    const l = layout("- one two three\n  - [x] deep", 60);
    expect(l.lines[0].marker).toEqual({ kind: "bullet", x: 0, depth: 0 });
    expect(l.lines[0].runs[0].x).toBe(12);
    // The rest of the item wraps under its text, not under the marker.
    expect(l.lines[1].marker).toBeUndefined();
    expect(l.lines[1].runs[0].x).toBe(12);
    const deep = l.lines[l.lines.length - 1];
    expect(deep.marker).toEqual({ kind: "check", x: 12, checked: true, line: 1 });
    expect(deep.runs[0].x).toBe(24);
  });

  it("centres paragraphs and headings line by line, and items that follow each other as one block", () => {
    const l = layoutRich(parseMarkdown("# Hi\nab\n- a\n- [x] long\n\n- b"), 100, 1000, 10, "grow", measure, "center");
    const [heading, body, a, long, , b] = l.lines;
    // Bold "Hi" is 19.2 wide at 16, "ab" 10 wide.
    expect(heading.runs[0].x).toBeCloseTo(40.4);
    expect(body.runs[0].x).toBe(45);
    // The widest item is 12 + 20 wide: both start at the left end of a block of 32.
    expect([a.marker!.x, long.marker!.x, a.runs[0].x, long.runs[0].x]).toEqual([34, 34, 46, 46]);
    // The empty line ends the block: "b" is 12 + 5 wide.
    expect(b.marker!.x).toBe(41.5);
    expect([heading.centred, body.centred, a.centred]).toEqual([true, true, undefined]);
  });

  it("gives the right end of the widest line, a marker without text included", () => {
    expect(layoutRich(parseMarkdown("abcd\n- a"), Infinity, Infinity, 10, "overflow", measure).width).toBe(20);
    expect(layoutRich(parseMarkdown("- "), Infinity, Infinity, 10, "overflow", measure).width).toBe(12);
  });

  it("makes room for a long number", () => {
    const l = layout("100. a", 200);
    expect(l.lines[0].marker).toEqual({ kind: "number", x: 0, label: "100." });
    expect(l.lines[0].runs[0].x).toBe(24);
  });

  it("marks struck and code runs", () => {
    const [line] = layout("~~a~~ `b`", 200).lines;
    expect(line.runs.map((r) => [r.text, !!r.strike, !!r.code, !!r.font.mono])).toEqual([
      ["a", true, false, false],
      [" ", false, false, false],
      ["b", false, true, true],
    ]);
  });

  it("keeps empty lines", () => {
    expect(texts(layout("a\n\nb"))).toEqual(["a", "", "b"]);
  });

  it("shrinks to fit with shrink, and keeps the size otherwise", () => {
    const text = parseMarkdown("# Title\n- one\n- two\n- three");
    const fitted = layoutRich(text, 100, 40, 32, "shrink", measure);
    expect(fitted.size).toBeLessThan(32);
    expect(fitted.height).toBeLessThanOrEqual(40);
    expect(layoutRich(text, 100, 40, 32, "grow", measure).size).toBe(32);
  });
});

describe("links", () => {
  it("carries a link to its runs and finds it under a point among the lines shown", () => {
    const l = layout("go [plan](https://example.com/plan)", 200);
    const run = l.lines[0].runs.find((r) => r.link)!;
    expect(run).toMatchObject({ text: "plan", link: "https://example.com/plan" });
    const within = { x: 0, y: 0, w: 200, h: 1000 };
    expect(linkAt({ layout: l, x: 0, top: 0, within }, run.x + 1, 5)).toEqual({ href: "https://example.com/plan", box: { x: run.x, y: 0, w: run.width, h: l.lines[0].height } });
    expect(linkAt({ layout: l, x: 0, top: 0, within }, 1, 5)).toBeNull();
    // A line cut off at the bottom shows no link.
    expect(linkAt({ layout: l, x: 0, top: 0, within: { x: 0, y: 0, w: 200, h: 5 } }, run.x + 1, 5)).toBeNull();
  });
});

describe("checkAt", () => {
  it("finds the box of a list item with its line of the text, and nothing in a line cut off", () => {
    const l = layout("one two three\n- [x] done", 50);
    const at = l.lines.findIndex((line) => line.marker?.kind === "check");
    const y = l.lines[at].top + l.lines[at].height / 2;
    expect(checkAt({ layout: l, x: 100, top: 0 }, 104, y)).toMatchObject({ line: 1, checked: true, box: { x: 101, w: 7 } });
    expect(checkAt({ layout: l, x: 100, top: 0 }, 115, y)).toBeNull();
    expect(checkAt({ layout: l, x: 100, top: 0 }, 104, 5)).toBeNull();
    expect(checkAt({ layout: l, x: 100, top: 0, within: { x: 100, y: 0, w: 50, h: y } }, 104, y)).toBeNull();
  });
});
