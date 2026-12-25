// The weight and the letter spacing of texts and of the text in shapes (drawing-style, formatted-text and copy-style specs,
// ADR-6J451XDN).
import { afterEach, describe, expect, it, vi } from "vitest";
import { restyledObject, styleAfter, restyle } from "../src/engine/commands";
import { pasteStyle, styleOf } from "../src/engine/copiedStyle";
import { toSvg } from "../src/engine/export";
import type { LaidRun } from "../src/engine/richText";
import { shapeFormatted, shapeTextLayout } from "../src/engine/shapes";
import { DEFAULT_STYLE, newTextIn, newTextOn } from "../src/engine/style";
import { faceOf, fontFor, type Measure } from "../src/engine/text";
import { textBox, textFormatted, textLines } from "../src/engine/textObject";
import type { BoardObject, ConnectorObject, NoteObject, ShapeObject, TextObject } from "../src/engine/types";
import { typedLines } from "../src/engine/textObject";
import { lettering } from "../src/engine/tools/field";

// Every character is half as wide as the font size, and six tenths when it is semibold, seven when bold.
const measure: Measure = (line, size, style = {}) => line.length * size * (style.bold ? 0.7 : style.weight === "semibold" ? 0.6 : 0.5) + Math.max(0, line.length - 1) * (style.spacing ?? 0) * size;

const text: TextObject = { id: "t", type: "text", x: 0, y: 0, text: "TITLE", size: 20, color: "#1e1e1e" };
const shape: ShapeObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 100, color: "#1e1e1e", width: 2, text: "TITLE", textSize: 20 };
const note: NoteObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "Lunch", color: "#ffec99" };
const arrow: ConnectorObject = { id: "a", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: "#1e1e1e", width: 2, text: "reads" };

const runsOf = (o: TextObject): LaidRun[] => textFormatted(o, measure)!.layout.lines.flatMap((l) => l.runs);

describe("letter spacing in the layout", () => {
  it("lies between the letters and grows with the size", () => {
    expect(textBox({ ...text, letterSpacing: 0.5 }, measure).w).toBeCloseTo(50 + 4 * 10);
    expect(textBox({ ...text, letterSpacing: 0.5, size: 40 }, measure).w).toBeCloseTo(2 * 90);
    expect(textBox({ ...text, letterSpacing: -0.05 }, measure).w).toBeCloseTo(50 - 4);
    expect(textBox({ ...text, text: "**TI**TLE", markdown: true, letterSpacing: 0.5 }, measure).w).toBeCloseTo(50 + 2 * 4 + 4 * 10);
  });

  it.each([
    ["as typed", "TITLE TITLE", {}],
    ["formatted", "*TITLE* TITLE", { markdown: true as const }],
  ])("does not count after the last letter where a line %s breaks", (_, words, more) => {
    const lines = (w: number) => Math.round(textBox({ ...text, ...more, text: words, letterSpacing: 0.5, w }, measure).h / 25);
    // Eleven letters and ten times the room between them.
    expect([lines(210), lines(209)]).toEqual([1, 2]);
    // The first line of two: five letters, four times the room.
    expect([lines(90), lines(89)]).toEqual([2, 4]);
  });

  it("puts the next piece of a line one room further on, and ends a piece at its last letter", () => {
    const [a, b] = runsOf({ ...text, text: "TI[TLE](https://example.com)", markdown: true, letterSpacing: 0.5 });
    expect([a.width, b.x, b.width]).toEqual([30, 40, 50]);
  });

  it("leaves code as it is, inline and in a block", () => {
    const [a, code, b] = runsOf({ ...text, text: "a`bcd`e", markdown: true, letterSpacing: 0.5 });
    expect([a.width, code.x, code.width, b.x, b.width]).toEqual([10, 20, 30, 50, 10]);
    const block = { ...text, text: "```\nab cd\n```", markdown: true as const };
    expect(textBox({ ...block, letterSpacing: 0.5 }, measure)).toEqual(textBox(block, measure));
  });

  it("makes the text of a shape smaller, and a growing shape taller", () => {
    const words = { ...shape, text: "Everything that has to be ready before the release" };
    for (const markdown of [{}, { markdown: true as const, text: "**Everything** that has to be ready before the release" }]) {
      const sized = (o: ShapeObject) => shapeFormatted(o, measure)?.layout.size ?? shapeTextLayout(o, measure).size;
      expect(sized({ ...words, ...markdown, letterSpacing: 0.4 })).toBeLessThan(sized({ ...words, ...markdown }));
      const op = restyle([{ ...words, ...markdown, h: 80, fit: "grow" }], new Set(["s"]), { letterSpacing: 0.4 }, measure);
      expect(op?.kind === "update" && (op.items[0].after as ShapeObject).h).toBeGreaterThan(80);
    }
  });

  it("is laid out as before without either property", () => {
    const seen = vi.fn(measure);
    textLines({ ...text, w: 30 }, seen);
    textFormatted({ ...text, text: "a **b**", markdown: true }, seen);
    for (const [, , style] of seen.mock.calls) {
      expect(style ?? {}).not.toHaveProperty("spacing");
      expect(style ?? {}).not.toHaveProperty("weight");
    }
  });
});

describe("weights", () => {
  it("are drawn as 500 and 600, and bold stays bold", () => {
    expect(fontFor(24, { weight: "medium" })).toBe("500 24px system-ui, sans-serif");
    expect(fontFor(24, { weight: "semibold", italic: true })).toBe("italic 600 24px system-ui, sans-serif");
    expect(fontFor(24, { weight: "semibold", bold: true })).toBe("bold 24px system-ui, sans-serif");
  });

  it("measure all of a formatted text but what is bold", () => {
    const wide = (words: string) => textBox({ ...text, text: words, markdown: true, weight: "semibold" }, measure).w;
    expect(wide("a *b*")).toBeCloseTo(3 * 12);
    expect(wide("a **b**")).toBeCloseTo(2 * 12 + 14);
    expect(wide("#### ab")).toBeCloseTo(2 * 14);
  });
});

describe("joined scripts", () => {
  it.each(["مرحبا", "Room ܫܠܡܐ", "ߒߞߏ", "ᠮᠣᠩᠭᠣᠯ", "\u{1e900}\u{1e901}", "ﺍ"])("have no spacing: %s", (words) => {
    expect(faceOf({ letterSpacing: 0.3, weight: "medium" }, words)).toEqual({ weight: "medium" });
  });

  it.each(["TITLE", "Жук", "שלום", "漢字", "नमस्ते", "😀"])("are not %s", (words) => {
    expect(faceOf({ letterSpacing: 0.3 }, words)).toEqual({ spacing: 0.3 });
  });
});

describe("a canvas without letter spacing", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("shows every text without it, with its weight", async () => {
    vi.resetModules();
    vi.stubGlobal("CanvasRenderingContext2D", class {});
    const old = await import("../src/engine/text");
    expect(old.faceOf({ font: "sans", weight: "medium", letterSpacing: 0.3 }, "TITLE")).toEqual({ family: "sans", weight: "medium" });
  });
});

describe("the field while writing", () => {
  it("is wider by the room after the last letter, which the browser counts to a line", () => {
    expect(lettering({ family: "sans", weight: "medium", spacing: 0.1 }, 40)).toMatchObject({ room: 4, style: { fontWeight: "500", letterSpacing: "4px" } });
    expect(lettering({}, 40)).toMatchObject({ room: 0, style: { fontWeight: "normal", letterSpacing: "normal" } });
    expect(typedLines("TITLE TITLE", { size: 20, w: 90, letterSpacing: 0.5 }, measure)).toHaveLength(2);
  });
});

describe("an SVG", () => {
  const svg = (o: BoardObject) => toSvg([o], measure, (size) => size, "white")!;

  it("has the weight and the spacing, and a centred line half a room further right", () => {
    expect(svg({ ...shape, weight: "semibold", letterSpacing: 0.5 })).toMatch(/<g [^>]*text-anchor="middle" font-weight="600" letter-spacing="0.5em"[^>]*>\n<text x="105"/);
    expect(svg(shape)).toMatch(/<text x="100"/);
    const formatted = svg({ ...shape, text: "**TITLE**", markdown: true, letterSpacing: 0.5 });
    expect(formatted).toMatch(/<text x="105"[^>]* text-anchor="middle" font-weight="bold" letter-spacing="0.5em"/);
  });

  it("has neither at code or at their defaults", () => {
    expect(svg({ ...text, text: "a `b`", markdown: true, letterSpacing: 0.5 })).toMatch(/<text(?![^>]*letter-spacing)[^>]*>b</);
    for (const o of [text, shape, { ...text, text: "a *b*", markdown: true as const }]) expect(svg(o)).not.toMatch(/font-weight|letter-spacing/);
  });
});

describe("picking them", () => {
  it("sets texts and shapes, leaves out the defaults, and leaves the rest and wrong values alone", () => {
    for (const o of [text, shape]) {
      const set = { ...o, weight: "medium", letterSpacing: 0.12 };
      expect(restyledObject(o, { weight: "medium", letterSpacing: 0.12 })).toEqual(set);
      expect(restyledObject(set as BoardObject, { weight: "regular", letterSpacing: 0 })).toEqual(o);
      expect(restyledObject(o, { weight: "bold" as never, letterSpacing: 0.6 })).toBe(o);
    }
    for (const o of [note, arrow]) expect(restyledObject(o, { weight: "medium", letterSpacing: 0.12 })).toBe(o);
  });

  it("is remembered for new texts and shapes, and not for connectors", () => {
    const style = styleAfter(DEFAULT_STYLE, { weight: "semibold", letterSpacing: 0.1 }, new Set(["text"]));
    const look = { markdown: true, font: "sans", weight: "semibold", letterSpacing: 0.1 };
    expect(newTextIn(style)).toEqual(look);
    expect(newTextOn("shape", style)).toEqual(look);
    expect(newTextOn("connector", style)).toEqual({ markdown: true, font: "sans" });
    expect(newTextIn(styleAfter(style, { weight: "regular", letterSpacing: 0 }, new Set(["shape"])))).toEqual({ markdown: true, font: "sans" });
    expect(styleAfter(DEFAULT_STYLE, { weight: "bold" as never, letterSpacing: 2 }, new Set(["text"]))).toBe(DEFAULT_STYLE);
  });

  it("goes along with a copied style, also the defaults", () => {
    const paste = (from: BoardObject, to: BoardObject) => {
      const op = pasteStyle([to], new Set([to.id]), styleOf([from])!, { measure, resized: (_, after) => after }, ["weight", "letterSpacing"]);
      return op?.kind === "update" ? op.items[0].after : to;
    };
    const title: TextObject = { ...text, weight: "semibold", letterSpacing: 0.1 };
    expect(paste(title, shape)).toEqual({ ...shape, weight: "semibold", letterSpacing: 0.1 });
    expect(paste(text, { ...shape, weight: "semibold", letterSpacing: 0.1 })).toEqual(shape);
    expect(paste(title, note)).toBe(note);
  });
});
