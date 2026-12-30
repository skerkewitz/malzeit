import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../src/engine/markdown";
import { columnWidths } from "../src/engine/markdownTable";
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
    expect([heading.align, body.align, a.align]).toEqual(["center", "center", undefined]);
  });

  it("aligns paragraphs and headings right line by line, and leaves lists, code and tables as in centred text", () => {
    const source = "# Hi\nab\n- a\n- [x] long\n```\nx\n```\n|aaaa|\n|--|\n|b|";
    const [l, centred] = (["right", "center"] as const).map((align) => layoutRich(parseMarkdown(source), 100, 1000, 10, "grow", measure, align));
    const [heading, body, ...rest] = l.lines;
    expect(heading.runs[0].x).toBeCloseTo(80.8);
    expect(body.runs[0].x).toBe(90);
    expect([heading.align, body.align]).toEqual(["right", "right"]);
    expect([rest, l.panels, l.rules]).toEqual([centred.lines.slice(2), centred.panels, centred.rules]);
    expect(l.width).toBe(100);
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
    expect(linkAt({ layout: l, family: undefined, x: 0, top: 0, within }, run.x + 1, 5)).toEqual({ href: "https://example.com/plan", box: { x: run.x, y: 0, w: run.width, h: l.lines[0].height } });
    expect(linkAt({ layout: l, family: undefined, x: 0, top: 0, within }, 1, 5)).toBeNull();
    // A line cut off at the bottom shows no link.
    expect(linkAt({ layout: l, family: undefined, x: 0, top: 0, within: { x: 0, y: 0, w: 200, h: 5 } }, run.x + 1, 5)).toBeNull();
  });
});

describe("checkAt", () => {
  it("finds the box of a list item with its line of the text, and nothing in a line cut off", () => {
    const l = layout("one two three\n- [x] done", 50);
    const at = l.lines.findIndex((line) => line.marker?.kind === "check");
    const y = l.lines[at].top + l.lines[at].height / 2;
    expect(checkAt({ layout: l, family: undefined, x: 100, top: 0 }, 104, y)).toMatchObject({ line: 1, checked: true, box: { x: 101, w: 7 } });
    expect(checkAt({ layout: l, family: undefined, x: 100, top: 0 }, 115, y)).toBeNull();
    expect(checkAt({ layout: l, family: undefined, x: 100, top: 0 }, 104, 5)).toBeNull();
    expect(checkAt({ layout: l, family: undefined, x: 100, top: 0, within: { x: 100, y: 0, w: 50, h: y } }, 104, y)).toBeNull();
  });
});

describe("code blocks", () => {
  const MONO = { mono: true };

  it("lie on a panel as wide as the area, in monospaced letters with their spaces", () => {
    const l = layout("a\n```\nif x\n    y\n```\nb", 200);
    expect(texts(l)).toEqual(["a", "if x", "    y", "b"]);
    const [a, first, second, b] = l.lines;
    expect([first.size, first.runs[0].font, first.runs[0].x]).toEqual([8.5, MONO, 4]);
    expect(first.runs[0].code).toBeUndefined();
    const [panel] = l.panels;
    expect(panel).toMatchObject({ x: 0, w: 200 });
    // A gap above and below the panel, and room inside it.
    expect(panel.top).toBeCloseTo(a.height + 2);
    expect(first.top).toBeCloseTo(panel.top + 4);
    expect(panel.top + panel.h).toBeCloseTo(second.top + second.height + 4);
    expect(b.top).toBeCloseTo(panel.top + panel.h + 2);
    expect(l.height).toBeCloseTo(b.top + b.height);
  });

  it("wrap a long line a little further in than it starts, and lose nothing", () => {
    // 92 wide inside the padding: 21 characters of 4.25.
    const l = layout("```\n  one two three four five six\n```", 100);
    expect(texts(l)).toEqual(["  one two three four", "five six"]);
    expect(l.lines[1].runs[0].x).toBeCloseTo(4 + 2 * 4.25 + 1.2 * 8.5);
    const word = "x".repeat(70);
    const long = layout("```\n" + word + "\n```", 100);
    expect(texts(long).join("")).toBe(word);
    for (const line of long.lines) for (const run of line.runs) expect(run.x + run.width).toBeLessThanOrEqual(96 + 1e-9);
  });

  it("stay aligned left where the text is centred", () => {
    const l = layoutRich(parseMarkdown("ab\n```\nx\n```"), 100, 1000, 10, "grow", measure, "center");
    expect(l.lines.map((line) => [line.runs[0].x, line.align])).toEqual([[45, "center"], [4, undefined]]);
    expect(l.panels[0]).toMatchObject({ x: 0, w: 100 });
  });

  it("run out of the area where they are cut off, without making anything smaller or wider", () => {
    const text = parseMarkdown("```\nshort\n" + "x".repeat(70) + "\n```");
    const l = layoutRich(text, 100, 100, 10, "shrink", measure, "left", true);
    expect(l.size).toBe(10);
    expect(l.lines.map((line) => [line.runs[0].text.length, line.cut])).toEqual([[5, undefined], [70, true]]);
    expect([l.width, l.panels[0].w]).toEqual([100, 100]);
    // Words outside of code wrap as ever.
    expect(texts(layoutRich(parseMarkdown("aaaaaa bbbbbb"), 50, 100, 10, "shrink", measure, "left", true))).toEqual(["aaaaaa", "bbbbbb"]);
  });

  it("show in the colours of a known language, wrapped or not, on a background of their own", () => {
    const l = layout("```java\n  return \"a b\"; // cd\n```", 96);
    expect(l.panels[0].coloured).toBe(true);
    expect(texts(l)).toEqual(['  return "a b"; //', "cd"]);
    expect(l.lines.map((line) => line.runs.map((r) => [r.text, r.ink]))).toEqual([
      [["  return ", "keyword"], ['"a b"', "text"], ["; ", "plain"], ["//", "comment"]],
      [["cd", "comment"]],
    ]);
    // The colours move nothing.
    const plain = layout("```\n  return \"a b\"; // cd\n```", 96);
    expect(texts(plain)).toEqual(texts(l));
    expect(plain.lines.map((line) => line.top)).toEqual(l.lines.map((line) => line.top));
    expect(plain.panels[0].coloured).toBeUndefined();
    expect(plain.lines[0].runs[0].ink).toBeUndefined();
  });

  it("take a long line without a blank", () => {
    const json = "[" + '"a":1,'.repeat(100_000) + "]";
    const l = layoutRich(parseMarkdown("```json\n" + json + "\n```"), 100, Infinity, 10, "grow", measure, "left", true);
    expect(texts(l)).toEqual([json]);
    // The size is the point: 600,000 characters take a busy machine seconds (issue #561).
  }, 30_000);

  it("lay out 2000 lines in a note in a moment", () => {
    const text = parseMarkdown("```ts\n" + 'export const a = `x ${b}` + "c"; // d\n'.repeat(2000) + "```");
    const start = performance.now();
    layoutRich(text, 168, 168, 32, "shrink", measure);
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it("reach as far as the widest line where nothing wraps", () => {
    const l = layoutRich(parseMarkdown("a much longer line\n```\nx\n```"), Infinity, Infinity, 10, "overflow", measure);
    expect([l.width, l.panels[0].w]).toEqual([90, 90]);
    const alone = layoutRich(parseMarkdown("```\nabcd\n```"), Infinity, Infinity, 10, "overflow", measure);
    expect(alone.width).toBeCloseTo(4 * 4.25 + 8);
    expect(alone.panels[0].w).toBe(alone.width);
  });

  it("shrink with the text until all of it fits", () => {
    const text = parseMarkdown("```\n" + "a line\n".repeat(12) + "```");
    const l = layoutRich(text, 168, 168, 32, "shrink", measure);
    expect(l.size).toBeLessThan(32);
    expect(l.height).toBeLessThanOrEqual(168);
    expect(l.height).toBeGreaterThan(160);
  });

  it("show one empty line when they hold none", () => {
    const l = layout("```");
    expect(texts(l)).toEqual([""]);
    expect(l.panels[0].h).toBeCloseTo(8.5 * LINE_HEIGHT + 8);
  });
});

describe("tables", () => {
  // At size 10 a plain character is 5 wide and a bold one 6, and a cell has 4 beside its text on each side.
  const small = "|a|bb|\n|-|-:|\n|cccc|d|";

  it("makes columns as wide as their content, and sets each line across all of them", () => {
    const l = layout(small, 200);
    expect(l.lines.map((line) => line.runs.map((r) => [r.text, r.x, !!r.font.bold]))).toEqual([
      [["a", 4, true], ["bb", 32, true]],
      [["cccc", 4, false], ["d", 39, false]],
    ]);
    expect(l.width).toBe(48);
    expect(l.height).toBeCloseTo(2 * (12.5 + 3));
    // Three lines across, three down, that below the header the thickest.
    expect(l.rules).toHaveLength(6);
    const [above, below, last] = l.rules;
    expect(below.h).toBeGreaterThan(above.h);
    expect(last.y + last.h / 2).toBeCloseTo(l.height);
  });

  it("centres the table as a block, and the cells as their column says", () => {
    const l = layoutRich(parseMarkdown("|aaaa|\n|:-:|\n|b|"), 100, 1000, 10, "grow", measure, "center");
    expect(l.lines[0].runs[0].x).toBe(38);
    expect(l.lines[1].runs[0].x).toBe(47.5);
    expect(l.lines[0].align).toBeUndefined();
  });

  it("wraps in the cells when the content is wider than the area, and keeps narrow columns", () => {
    const l = layout("|n|text|\n|-|-|\n|1|one two three four five|", 80);
    expect(l.width).toBeCloseTo(80);
    expect(l.lines.length).toBeGreaterThan(2);
    expect(l.lines[1].runs.map((r) => r.text)).toEqual(["1", "one two"]);
    for (const line of l.lines) for (const run of line.runs) expect(run.x + run.width).toBeLessThanOrEqual(76.1);
    for (const [i, line] of l.lines.entries()) if (i) expect(line.top).toBeGreaterThanOrEqual(l.lines[i - 1].top + l.lines[i - 1].height - 1e-9);
  });

  it("shrinks before it breaks a word, but not for a very long one", () => {
    const words = layoutRich(parseMarkdown("|Person|Work|\n|-|-|\n|Alexander|Deployment|"), 60, 1000, 10, "shrink", measure);
    expect(words.size).toBeLessThan(10);
    expect(words.size).toBeGreaterThan(5);
    expect(texts(words)).toEqual(["PersonWork", "AlexanderDeployment"]);
    const long = layoutRich(parseMarkdown("|a|\n|-|\n|" + "x".repeat(60) + "|"), 120, 1000, 10, "shrink", measure);
    expect(long.size).toBe(10);
    expect(long.lines.length).toBeGreaterThan(2);
  });

  it("breaks words where the size is fixed, and stays inside the area", () => {
    const l = layout("|Person|Work|\n|-|-|\n|Alexander|Deployment|", 60);
    expect(l.size).toBe(10);
    expect(l.width).toBeCloseTo(60);
  });

  it("never wraps in a text, and survives a row without cells and an area without room", () => {
    const l = layoutRich(parseMarkdown("|a|b|\n|-|-|\n|" + "word ".repeat(40) + "|x|"), Infinity, Infinity, 10, "overflow", measure);
    expect(l.lines).toHaveLength(2);
    expect(layout("|a|b|\n|-|-|\n|\n|x|", 3).lines.length).toBeGreaterThan(2);
  });

  it("finds the link in the cell under the point, also in the second column", () => {
    const l = layout("|a|b|\n|-|-|\n|[x](https://a.example/)|[y](https://b.example/)|", 200);
    const placed = { layout: l, family: undefined, x: 100, top: 100 };
    const [x, y] = l.lines[1].runs;
    const at = 100 + l.lines[1].top + 5;
    expect(linkAt(placed, 100 + x.x + 1, at)?.href).toBe("https://a.example/");
    expect(linkAt(placed, 100 + y.x + 1, at)?.href).toBe("https://b.example/");
  });
});

describe("columnWidths", () => {
  it("shares the room in proportion, never below the least a column needs", () => {
    expect(columnWidths([10, 20], [5, 5], 40)).toEqual({ widths: [10, 20], tight: false });
    expect(columnWidths([100, 300], [5, 5], 200)).toEqual({ widths: [50, 150], tight: false });
    expect(columnWidths([20, 180], [20, 5], 100)).toEqual({ widths: [20, 80], tight: false });
    expect(columnWidths([100, 300], [100, 100], 100)).toEqual({ widths: [50, 50], tight: true });
  });
});

describe("a table and code in one text", () => {
  const code = "```java\nreturn 1;\n```";
  const table = "| ab | c |\n|----|---|\n| de | `return` |";

  it("keep their own look, whichever comes first", () => {
    for (const text of [`${code}\n${table}`, `${table}\n\n${code}`]) {
      const l = layout(text, 300);
      const inks = l.lines.flatMap((line) => line.runs.map((r) => [r.text, r.ink]));
      // The code of a cell belongs to no block, so it has no colours.
      expect(inks).toContainEqual(["return ", "keyword"]);
      expect(inks).toContainEqual(["return", undefined]);
      expect(l.panels.map((p) => p.coloured)).toEqual([true]);
      const [panel] = l.panels;
      expect(l.rules.length).toBeGreaterThan(0);
      for (const rule of l.rules) expect(rule.y + rule.h <= panel.top || rule.y >= panel.top + panel.h).toBe(true);
    }
  });

  it("shrink together until both fit", () => {
    const l = layoutRich(parseMarkdown(`${code}\n${table}\n\n${code}\n${table}`), 168, 168, 32, "shrink", measure);
    expect(l.size).toBeLessThan(32);
    expect(l.height).toBeLessThanOrEqual(168);
    expect(l.panels.map((p) => p.coloured)).toEqual([true, true]);
  });
});
