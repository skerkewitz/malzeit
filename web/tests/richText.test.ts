import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../src/engine/markdown";
import { layoutRich, linkAt, type RichLayout } from "../src/engine/richText";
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
    expect(deep.marker).toEqual({ kind: "check", x: 12, checked: true });
    expect(deep.runs[0].x).toBe(24);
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
    expect(linkAt(l, 0, 0, within, run.x + 1, 5)).toEqual({ href: "https://example.com/plan", box: { x: run.x, y: 0, w: run.width, h: l.lines[0].height } });
    expect(linkAt(l, 0, 0, within, 1, 5)).toBeNull();
    // A line cut off at the bottom shows no link.
    expect(linkAt(l, 0, 0, { x: 0, y: 0, w: 200, h: 5 }, run.x + 1, 5)).toBeNull();
  });
});
