// A legend of the meanings on a board, and the examples of the help (shape-meanings spec). Both are
// ordinary objects: once a legend is on the board, nothing ties it to the shapes it explains
// (ADR-6HXZYKRE).
import { ARROW_WORDS, type ArrowWord } from "./arrowWords";
import { definitionOf } from "./objects";
import { newId } from "./ids";
import { entryOf, kindOf, SHAPE_MEANINGS, type Example, type Meaning } from "./shapes";
import { DEFAULT_STYLE, reshaped } from "./style";
import type { Measure } from "./text";
import { boundsOf, transform, translation } from "./transform";
import type { BoardObject, ConnectorObject, ShapeEntry, ShapeObject, TextObject } from "./types";

/** The room between the board's objects and the legend below them, in board units. */
export const LEGEND_GAP = 40;
/** Tall enough to tell the round corners of a step from a start. */
const SAMPLE = { w: 72, h: 48 };
/** From one row to the next. */
const ROW = 62;
const TEXT_X = SAMPLE.w + 20;
const TITLE = 44;

const MEANINGS: readonly Meaning[] = SHAPE_MEANINGS.flatMap((m) => m.shapes);

/** A shape with the meaning and form of `kind`. */
function shapeOf(kind: ShapeEntry, x: number, y: number, w: number, h: number, text?: string): ShapeObject {
  const { color, font } = DEFAULT_STYLE;
  return reshaped({ id: newId(), type: "shape", shape: kindOf(kind), x, y, w, h, color, width: 2, font, ...(text && { text, textSize: 16 }) }, kind) as ShapeObject;
}

function arrowOf(x1: number, x2: number, y: number, text?: string): ConnectorObject {
  const { color, font } = DEFAULT_STYLE;
  return { id: newId(), type: "connector", x1, y1: y, x2, y2: y, color, width: 2, endHead: "arrow", font, ...(text && { text }) };
}

/** The meanings and words `objects` use, in the order the choosers show them. */
export function meaningsIn(objects: readonly BoardObject[]): { shapes: Meaning[]; words: ArrowWord[] } {
  const kinds = new Set<string>();
  const texts = new Set<string>();
  for (const o of objects) {
    if (o.type === "shape") kinds.add(entryOf(o));
    else if (o.type === "connector" && (o.startHead || o.endHead) && o.text) texts.add(o.text.trim().toLowerCase());
  }
  return { shapes: MEANINGS.filter((m) => kinds.has(m.kind)), words: ARROW_WORDS.filter((w) => texts.has(w.word)) };
}

/** A legend for `objects`, one group below them all; empty when none of them has a meaning. */
export function legendFor(objects: BoardObject[], measure: Measure): BoardObject[] {
  const { shapes, words } = meaningsIn(objects);
  const box = boundsOf(objects, measure);
  if (!box || shapes.length + words.length === 0) return [];
  const { color, font } = DEFAULT_STYLE;
  const text = (x: number, y: number, size: number, content: string): TextObject => ({ id: newId(), type: "text", x, y, text: content, size, color, markdown: true, font });
  const made: BoardObject[] = [text(0, 0, 24, "**Legend**")];
  let y = TITLE;
  /** A row with `sample` in it, and its text level with the sample's middle. */
  const row = (sample: BoardObject, name: string, says: string): void => {
    const words = text(TEXT_X, y, 16, `**${name}**: ${says}`);
    const { h } = definitionOf(words).bounds(words, measure);
    made.push(sample, { ...words, y: y + (SAMPLE.h - h) / 2 });
    y += ROW;
  };
  for (const { kind, name, says } of shapes) {
    // A person as wide as the others would be all shoulders.
    const w = kind === "person" ? SAMPLE.h : SAMPLE.w;
    row(shapeOf(kind, (SAMPLE.w - w) / 2, y, w, SAMPLE.h), name, says);
  }
  for (const { word, says } of words) row(arrowOf(0, SAMPLE.w, y + SAMPLE.h / 2), word, says);
  const groups = [newId()];
  const top = boundsOf(made, measure)!;
  const place = translation(box.x - top.x, box.y + box.h + LEGEND_GAP - top.y);
  return made.map((o) => ({ ...transform(o, place), groups }));
}

const example = ({ kind, text }: Example, x: number) => shapeOf(kind, x, 0, 130, kind === "person" ? 84 : 60, text);

/** The example of a shape in the help. */
export function exampleOfShape(m: Meaning): BoardObject[] {
  return [example({ kind: m.kind, text: m.example }, 0)];
}

/** The example of a word in the help: an arrow with it between two shapes. */
export function exampleOfWord({ word, from, to }: ArrowWord): BoardObject[] {
  const start = example(from, 0);
  const end = example(to, 280);
  const middle = Math.max(start.h, end.h) / 2;
  return [{ ...start, y: middle - start.h / 2 }, { ...end, y: middle - end.h / 2 }, arrowOf(134, 276, middle, word)];
}
