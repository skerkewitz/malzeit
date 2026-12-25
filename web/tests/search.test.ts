// What the search on the board finds, in which order, and where the words lie (board-search spec).
import { describe, expect, it } from "vitest";
import { readable } from "../src/engine/markdown";
import { boxAround, hitsIn, piecesOf, wanted, wordsIn } from "../src/engine/search";
import type { Measure } from "../src/engine/text";
import type { BoardObject } from "../src/engine/types";

/** Every letter is half as wide as it is high. */
const measure: Measure = (line, size) => (line.length * size) / 2;
const note = (id: string, text: string, x = 0, y = 0, more = {}): BoardObject => ({ id, type: "note", x, y, w: 200, h: 200, text, color: "#ffec99", ...more });
const text = (id: string, text: string, x = 0, y = 0, more = {}): BoardObject => ({ id, type: "text", x, y, text, size: 20, color: "#1e1e1e", ...more });
const frame = (id: string, name: string, x: number, y: number, more = {}): BoardObject => ({ id, type: "frame", x, y, w: 1000, h: 600, name, ...more });
const ids = (objects: BoardObject[], typed: string) => hitsIn(objects, wanted(typed), measure).map((h) => h.id);
const words = (o: BoardObject, typed: string) => wordsIn(piecesOf(o, "text", measure, 1), wanted(typed), measure);

describe("what is found", () => {
  it("every text of every type, one hit for each", () => {
    const objects: BoardObject[] = [
      note("note", "the API, and the api again", 0, 0),
      text("text", "api", 0, 300),
      { id: "shape", type: "shape", shape: "rect", x: 0, y: 600, w: 200, h: 100, color: "#1e1e1e", width: 2, text: "Api" },
      { id: "arrow", type: "connector", x1: 0, y1: 900, x2: 800, y2: 900, color: "#1e1e1e", width: 2, startText: "api 1", text: "api 2", endText: "api 3" },
      frame("frame", "API design", 0, 1200),
      { id: "flow", type: "mermaid", x: 0, y: 2000, w: 100, h: 100, source: "flowchart LR\n  api --> B" },
      { id: "image", type: "image", x: 0, y: 2300, w: 100, h: 100, picture: "p", name: "api.png", description: "The api" },
      { id: "stroke", type: "stroke", points: [0, 0, 1, 1], color: "#1e1e1e", width: 3 },
    ];
    const hits = hitsIn(objects, wanted("api"), measure).map((h) => `${h.id} ${h.place}`);
    expect(hits).toHaveLength(10);
    expect(new Set(hits)).toEqual(new Set(["note text", "text text", "shape text", "arrow startText", "arrow text", "arrow endText", "frame name", "flow text", "image name", "image description"]));
  });

  it("upper and lower case, accents and line breaks make no difference", () => {
    const objects = [note("a", "Café\nMÜNCHEN Straße"), note("b", "Cafe\u0301", 0, 300)];
    expect(ids(objects, "CAFE")).toEqual(["a", "b"]);
    expect(ids(objects, "café  munchen")).toEqual(["a"]);
    expect(ids(objects, "strasse")).toEqual(["a"]);
    expect(ids(objects, "  ")).toEqual([]);
    expect(ids(objects, "")).toEqual([]);
  });

  it("Markdown as it reads, and signs where it is not read as Markdown", () => {
    const typed = "The **release** notes";
    expect(ids([note("a", typed, 0, 0, { markdown: true }), note("b", typed, 0, 300)], "release notes")).toEqual(["a"]);
    expect(ids([note("a", typed, 0, 0, { markdown: true }), note("b", typed, 0, 300)], "**release")).toEqual(["b"]);
    expect(readable("# One\n- [ ] two\n3. three\n```java\nint a;\n```\n| a | **b** |\n|---|---|\n| c | d |")).toBe("One\ntwo\n3. three\nint a;\na b\nc d");
  });
});

describe("the reading order", () => {
  it("line by line from the top left, whatever the drawing order", () => {
    const objects = [note("d", "x", 300, 330), note("b", "x", 300, -20), note("c", "x", 0, 300), note("a", "x", 0, 0)];
    expect(ids(objects, "x")).toEqual(["a", "b", "c", "d"]);
  });

  it("frame by frame, a frame's name first and frames in frames in their place", () => {
    const objects = [
      note("right", "x", 1200, 100, { frame: "two" }),
      note("inner note", "x", 520, 100, { frame: "inner" }),
      note("left", "x", 20, 100, { frame: "one" }),
      note("low", "x", 20, 350, { frame: "one" }),
      frame("one", "One x", 0, 0),
      { ...frame("inner", "Inner", 500, 80, { frame: "one" }), w: 300, h: 250 } as BoardObject,
      frame("two", "Two", 1100, 0),
      note("free", "x", 0, 900),
    ];
    expect(ids(objects, "x")).toEqual(["one", "left", "inner note", "low", "right", "free"]);
  });
});

describe("where the words are", () => {
  it("counts the room between spaced letters, and takes it for no space where the look changes", () => {
    const spaced: Measure = (line, size, style) => measure(line, size) + Math.max(0, line.length - 1) * (style?.spacing ?? 0) * size;
    const typed = (more: object) => wordsIn(piecesOf(text("t", "SECTION TITLE", 0, 0, { letterSpacing: 0.5, ...more }), "text", spaced, 1), wanted("title"), spaced);
    // Every letter is 10 wide, with 10 after it; eight come first.
    expect(typed({})).toEqual([{ x: 160, y: 0, w: 90, h: 25 }]);
    const parts = typed({ text: "SECTION TI**TLE**", markdown: true });
    expect(parts.map(({ x, w }) => [x, w])).toEqual([[160, 30], [200, 50]]);
    expect(ids([text("t", "SECTION TI**TLE**", 0, 0, { letterSpacing: 0.5, markdown: true })], "title")).toEqual(["t"]);
    const centred: BoardObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 300, h: 100, color: "#1e1e1e", width: 2, text: "TITLE", textSize: 20, letterSpacing: 0.5 };
    expect(wordsIn(piecesOf(centred, "text", spaced, 1), wanted("title"), spaced)).toMatchObject([{ x: 105, w: 90 }]);
  });

  it("in a text as typed, each time", () => {
    expect(words(text("t", "ab cd ab", 100, 50), "AB")).toEqual([
      { x: 100, y: 50, w: 20, h: 25 },
      { x: 160, y: 50, w: 20, h: 25 },
    ]);
  });

  it("over a bold word and over the end of a line that wraps", () => {
    const [bold, plain, ...rest] = words(text("t", "The **release** notes", 0, 0, { markdown: true }), "lease no");
    expect(rest).toEqual([]);
    expect(bold.x + bold.w).toBeCloseTo(plain.x);
    const wrapped = words(text("t", "one two", 0, 0, { w: 45 }), "one two");
    expect(wrapped.map((b) => b.y)).toEqual([0, 25]);
  });

  it("in a centred note inside its text", () => {
    const o = note("n", "hello there");
    const [box] = words(o, "there");
    const all = boxAround(piecesOf(o, "text", measure, 1))!;
    expect(box.x).toBeGreaterThanOrEqual(all.x);
    expect(box.x + box.w).toBeCloseTo(all.x + all.w);
  });
});
