// The cases of testdata/texts/, which the coding agent's tool runs too: how large texts are, and where those of
// connectors lie, measured with the tool's table of widths in place of the fonts. MALZEIT_WRITE_CASES=1 writes what the
// app gives into the file.
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { geometryOf } from "../src/engine/connectorPath";
import { deriveConnectors, placeBoundEnds } from "../src/engine/connectors";
import { piecesOf } from "../src/engine/search";
import { connectorTexts } from "../src/engine/connectorText";
import { noteFormatted, noteLayout } from "../src/engine/note";
import { shapeFormatted, shapeTextLayout } from "../src/engine/shapes";
import type { FontStyle, Measure } from "../src/engine/text";
import { blockHeight } from "../src/engine/textLayout";
import { textBox } from "../src/engine/textObject";
import type { BoardObject, ShapeObject } from "../src/engine/types";

type Table = number | Record<string, string>;
type Expected = Record<string, { w?: number; h?: number; size?: number; starts?: number[]; labels?: Record<string, number[]>; way?: number[] }>;
interface Case {
  name: string;
  objects: BoardObject[];
  expected: Expected;
}

const place = (path: string) => new URL(`../../${path}`, import.meta.url);
const { weights, ...widths } = JSON.parse(readFileSync(place("agent/malzeit-room/widths.json"), "utf8")) as Record<string, Record<string, Table>> & { weights: Record<string, Record<string, number>> };
const cases = JSON.parse(readFileSync(place("testdata/texts/cases.json"), "utf8")) as Case[];

const byCharacter = new Map(
  Object.entries(widths).flatMap(([font, styles]) =>
    Object.entries(styles).map(([style, table]) => [`${font} ${style}`, typeof table === "number" ? table : new Map(Object.entries(table).flatMap(([w, chars]) => [...chars].map((c) => [c, Number(w)] as const)))] as const),
  ),
);

const isMark = (c: string) => /[\p{Mn}\p{Me}\p{Cf}]/u.test(c);

/** As in agent/malzeit-room/measure.py. */
const measure: Measure = (line, size, style = {}) => {
  const letters = [...line].filter((c) => !isMark(c)).length;
  const room = letters ? (letters - 1) * (style.spacing ?? 0) * size : 0;
  const { bold, weight, ...rest } = style;
  if (bold || !weight) return unspaced(line, size, style) + room;
  const between = [...line].map((c) => {
    const regular = unspaced(c, size, rest);
    return regular + weights[fontOf(c, style)][weight] * (unspaced(c, size, { ...rest, bold: true }) - regular);
  });
  return between.reduce((sum, w) => sum + w, 0) + room;
};

/** The font `c` comes from: that of `style`, or Sans for what it does not have. */
function fontOf(c: string, style: FontStyle): string {
  const font = style.mono ? "mono" : (style.family ?? "sans");
  const table = byCharacter.get(`${font} regular`)!;
  return typeof table === "number" || table.has(c) || table.has(c.normalize("NFD")[0]) ? font : "sans";
}

/** The width of `line` without its weight and letter spacing. */
const unspaced: Measure = (line, size, style = {}) => {
  const face = `${style.bold ? "bold" : ""}${style.bold && style.italic ? "-" : ""}${style.italic ? "italic" : ""}` || "regular";
  const sans = byCharacter.get(`sans ${face}`) as Map<string, number>;
  const own = byCharacter.get(`${style.mono ? "mono" : (style.family ?? "sans")} ${face}`)!;
  const widthOf = (c: string): number => {
    if (isMark(c)) return 0;
    const plain = c.normalize("NFD")[0];
    if (typeof own === "number") {
      if (c < "\u2000" || sans.has(c)) return own;
    } else if (own.has(c) || own.has(plain)) return own.get(c) ?? own.get(plain)!;
    return sans.get(c) ?? sans.get(plain) ?? (/\p{Script=Han}/u.test(c) ? 1000 : 600);
  };
  return ([...line].reduce((sum, c) => sum + widthOf(c), 0) * size) / 1000;
};

const round = (v: number) => Math.round(v * 1000) / 1000;

/** Where the lines of the text in `o` start that have words, from its left side. */
function startsOf(o: ShapeObject): number[] {
  const starts = new Map<number, number>();
  for (const { text, x, line } of piecesOf(o, "text", measure, 1)) if (text.trim()) starts.set(line, Math.min(x, starts.get(line) ?? Infinity));
  return [...starts.values()].map((x) => round(x - o.x));
}

function measured(objects: BoardObject[]): Expected {
  const board = structuredClone(objects);
  placeBoundEnds(board, measure);
  deriveConnectors(board, measure);
  const out: Expected = {};
  for (const o of board) {
    if (o.type === "text") {
      const { w, h } = textBox(o, measure);
      out[o.id] = { w: round(w), h: round(h) };
    } else if (o.type === "note" || (o.type === "shape" && o.text)) {
      const formatted = (o.type === "note" ? noteFormatted(o, measure) : shapeFormatted(o, measure))?.layout;
      const typed = o.type === "note" ? noteLayout(o, measure) : shapeTextLayout(o, measure);
      out[o.id] = formatted ? { size: round(formatted.size), h: round(formatted.height) } : { size: round(typed.size), h: round(blockHeight(typed.lines.length, typed.size)) };
      if (o.type === "shape" && o.textAlign) out[o.id].starts = startsOf(o);
    } else if (o.type === "connector") {
      const { labels } = connectorTexts(o, measure);
      out[o.id] = { way: geometryOf(o).path.map(round), labels: Object.fromEntries(labels.map(({ place, box }) => [place, [box.x, box.y, box.w, box.h].map(round)])) };
    }
  }
  return out;
}

if (process.env.MALZEIT_WRITE_CASES) {
  const lines = cases.map(({ name, objects }) => {
    const expected = Object.entries(measured(objects)).map(([id, value]) => `   ${JSON.stringify(id)}: ${JSON.stringify(value)}`);
    return ` {"name": ${JSON.stringify(name)}, "objects": [\n${objects.map((o) => `   ${JSON.stringify(o)}`).join(",\n")}\n  ], "expected": {\n${expected.join(",\n")}\n  }}`;
  });
  writeFileSync(place("testdata/texts/cases.json"), `[\n${lines.join(",\n")}\n]\n`);
}

describe("the cases of testdata/texts/", () => {
  it.skipIf(process.env.MALZEIT_WRITE_CASES).each(cases)("$name", ({ objects, expected }) => {
    expect(measured(objects)).toEqual(expected);
  });
});
