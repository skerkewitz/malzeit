import { existsSync, readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { restyle, restyledObject, styleAfter } from "../src/engine/commands";
import { connectorTexts } from "../src/engine/connectorText";
import { toSvg } from "../src/engine/export";
import { UsedCharacters } from "../src/engine/fonts";
import holds from "../src/engine/fonts/fonts.json";
import { noteLayout } from "../src/engine/note";
import { DEFAULT_STYLE } from "../src/engine/style";
import { fontFor, type Measure } from "../src/engine/text";
import { textBox } from "../src/engine/textObject";
import type { BoardObject, ConnectorObject, NoteObject, ShapeObject, TextObject } from "../src/engine/types";

// Letters are half as wide as the size, those of the handwritten font as wide as it, and code twice.
const measure: Measure = (line, size, style) => line.length * size * (style?.mono ? 2 : style?.family === "hand" ? 1 : 0.5);

const text: TextObject = { id: "t", type: "text", x: 0, y: 0, text: "Plan", size: 20, color: "#1e1e1e" };
const note: NoteObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "Lunch", color: "#ffec99" };
const arrow: ConnectorObject = { id: "c", type: "connector", x1: 0, y1: 0, x2: 400, y2: 0, color: "#1e1e1e", width: 2, text: "reads" };
const shape: ShapeObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 120, h: 40, color: "#1e1e1e", width: 2, text: "all that is ready", fit: "grow" };

describe("the cut fonts (dev/cut_fonts.py)", () => {
  const folder = new URL("../src/engine/fonts/", import.meta.url);

  it("are four families, upright and italic, in two files each, and fonts.json lists them all", () => {
    const files = readdirSync(folder).filter((f) => f.endsWith(".woff2"));
    expect(files).toHaveLength(16);
    expect(Object.keys(holds).map((k) => `${k}.woff2`).sort()).toEqual(files.sort());
    for (const font of ["sans", "serif", "mono", "hand"]) expect(existsSync(new URL(`${font}.OFL.txt`, folder))).toBe(true);
  });

  it("have the letters of the languages malzeit is used in, and the signs people type", () => {
    for (const font of ["sans", "serif", "mono", "hand"] as const) {
      const used = new UsedCharacters();
      used.add("Grüße, façade, Łódź, Příliš, Жук → ≤ ✓ „so“ – €", { family: font });
      expect(used.files().every((key) => key.startsWith(font)), font).toBe(font !== "mono");
    }
  });
});

describe("UsedCharacters", () => {
  const files = (...added: Parameters<UsedCharacters["add"]>[]) => {
    const used = new UsedCharacters();
    for (const [words, style] of added) used.add(words, style);
    return used.files();
  };

  it("names the files the characters are in, and none for the system's font", () => {
    expect(files(["Plan", { family: "serif" }])).toEqual(["serif-roman-base"]);
    expect(files(["Plan", { family: "serif", italic: true }], ["Жук", { family: "serif" }])).toEqual(["serif-roman-ext", "serif-italic-base"]);
    expect(files(["Plan", {}], ["code", { mono: true }])).toEqual([]);
  });

  it("takes code from the mono font, and what a font lacks from the sans one", () => {
    expect(files(["code", { family: "hand", mono: true }])).toEqual(["mono-roman-base"]);
    expect(files(["α", { family: "hand" }])).toEqual(["sans-roman-ext"]);
    expect(files(["漢😀", { family: "hand" }])).toEqual([]);
  });
});

describe("text in a font", () => {
  it("is measured in it, for a text, a note and a connector", () => {
    expect(textBox(text, measure).w).toBe(40);
    expect(textBox({ ...text, font: "hand" }, measure).w).toBe(80);
    expect(textBox({ ...text, font: "hand", text: "**Plan**", markdown: true }, measure).w).toBe(80);
    expect(noteLayout({ ...note, text: "Lunches" }, measure)).toEqual({ size: 32, lines: ["Lunches"] });
    expect(noteLayout({ ...note, text: "Lunches", font: "hand" }, measure).lines).not.toEqual(["Lunches"]);
    const widthOf = (o: ConnectorObject) => connectorTexts(o, measure).labels[0].box.w;
    expect(widthOf({ ...arrow, font: "hand" })).toBe(2 * widthOf(arrow));
  });

  it("sets the cells of a table, which are as wide as their words in it", () => {
    const table: TextObject = { ...text, text: "|ab|cd|\n|-|-|\n|ef|gh|", markdown: true };
    // Four letters, ten wider each in the handwritten font.
    expect(textBox({ ...table, font: "hand" }, measure).w - textBox(table, measure).w).toBeCloseTo(4 * 10);
  });

  it("falls back to the sans font before the system's, and keeps the system's code apart", () => {
    expect(fontFor(24)).toBe("24px system-ui, sans-serif");
    expect(fontFor(24, { family: "sans", bold: true })).toBe("bold 24px Inter, system-ui, sans-serif");
    expect(fontFor(24, { family: "hand" })).toBe("24px 'Shantell Sans', Inter, system-ui, sans-serif");
    expect(fontFor(24, { family: "hand", mono: true })).toBe("24px 'JetBrains Mono', Inter, system-ui, sans-serif");
    expect(fontFor(24, { mono: true })).toMatch(/^24px ui-monospace/);
  });

  it("is named in an SVG, with code in malzeit's mono", () => {
    const svg = (o: BoardObject) => toSvg([o], measure, (size) => size, "white")!;
    expect(svg(text)).toContain('font-family="system-ui, sans-serif"');
    expect(svg({ ...text, font: "serif" })).toContain("font-family=\"'Source Serif 4', Inter, system-ui, sans-serif\"");
    const formatted = svg({ ...text, font: "serif", text: "a `b`", markdown: true });
    expect(formatted).toMatch(/<g [^>]*font-family="'Source Serif 4'/);
    expect(formatted).toMatch(/<text [^>]*font-family="'JetBrains Mono'[^>]*>b</);
  });
});

describe("picking a font", () => {
  it("sets it on what holds text, and leaves out what does not or a font there is not", () => {
    for (const o of [text, note, arrow, shape]) expect(restyledObject(o, { font: "mono" })).toEqual({ ...o, font: "mono" });
    const stroke: BoardObject = { id: "p", type: "stroke", points: [0, 0, 1, 1], color: "#1e1e1e", width: 3 };
    expect(restyledObject(stroke, { font: "mono" })).toBe(stroke);
    expect(restyledObject(text, { font: "Arial" as never })).toBe(text);
    expect(styleAfter(DEFAULT_STYLE, { font: "mono" }, new Set()).font).toBe("mono");
    expect(styleAfter(DEFAULT_STYLE, { font: "Arial" as never }, new Set())).toBe(DEFAULT_STYLE);
  });

  it("lets a growing shape be as tall as its text needs", () => {
    const op = restyle([shape], new Set(["s"]), { font: "hand" }, measure);
    expect(op?.kind === "update" && (op.items[0].after as ShapeObject).h).toBeGreaterThan(shape.h);
  });
});

describe("while the fonts are on their way", () => {
  afterEach(() => vi.resetModules());

  it("a growing shape keeps its height, and layouts are made again afterwards", async () => {
    vi.resetModules();
    const { waitForFonts, onFontsReady, fontsReady } = await import("../src/engine/fontsReady");
    const { grown } = await import("../src/engine/shapes");
    const { forgetLayouts, layoutCache } = await import("../src/engine/layoutCache");
    let come!: () => void;
    waitForFonts(new Promise((resolve) => (come = resolve)));
    const told = vi.fn();
    onFontsReady(told);
    const tall = { ...shape, font: "hand" as const };
    expect(fontsReady()).toBe(false);
    expect(grown(tall, measure)).toBe(tall);
    come();
    await vi.waitFor(() => expect(told).toHaveBeenCalledOnce());
    expect(grown(tall, measure).h).toBeGreaterThan(tall.h);
    const kept = layoutCache<object, number>();
    kept.set(tall, 1);
    expect(kept.get(tall)).toBe(1);
    forgetLayouts();
    expect(kept.get(tall)).toBeUndefined();
  });
});
