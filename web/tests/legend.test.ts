// The legend and the sentences it shares with the help (shape-meanings spec, ADR-6HXZYKRE).
import { describe, expect, it } from "vitest";
import { ARROW_WORDS } from "../src/engine/arrowWords";
import { checkedObject } from "../src/engine/format";
import { exampleOfShape, exampleOfWord, legendFor, meaningsIn } from "../src/engine/legend";
import { entryOf, kindOf, SHAPE_MEANINGS } from "../src/engine/shapes";
import { reshaped } from "../src/engine/style";
import { boundsOf } from "../src/engine/transform";
import type { BoardObject, ConnectorObject, ShapeEntry } from "../src/engine/types";

const measure = (text: string, size: number) => text.length * size * 0.5;
const shape = (kind: ShapeEntry, x = 100) => reshaped({ id: `${kind}${x}`, type: "shape", shape: kindOf(kind), x, y: 50, w: 200, h: 100, color: "#e03131", width: 3 }, kind);
const line = (changes: Partial<ConnectorObject>): BoardObject => ({ id: "c", type: "connector", x1: 0, y1: 60, x2: 90, y2: 60, color: "#1e1e1e", width: 3, ...changes });
const arrow = (changes: Partial<ConnectorObject>) => line({ endHead: "arrow", ...changes });
const texts = (objects: BoardObject[]) => objects.flatMap((o) => (o.type === "text" ? [o.text] : []));
const MEANINGS = SHAPE_MEANINGS.flatMap((g) => g.shapes);

describe("a legend", () => {
  it("has a row for each meaning and word in use, in the choosers' order: A legend for what is used", () => {
    const board = [arrow({ text: "yes" }), shape("decision"), shape("rect"), shape("step"), shape("step", 400)];
    const legend = legendFor(board, measure);
    expect(texts(legend)).toEqual([
      "**Legend**",
      "**Step**: Something that is done",
      "**Decision**: A question; each arrow that leaves it is an answer",
      "**yes**: The way on when the answer is yes",
    ]);
    expect(legend.flatMap((o) => (o.type === "shape" ? [entryOf(o)] : []))).toEqual(["step", "decision"]);
    expect(legend.filter((o) => o.type === "connector")).toHaveLength(1);
  });

  it("is one group of valid objects 40 below the board, level with its left", () => {
    const board = [...MEANINGS.map((m, i) => shape(m.kind, -300 + 250 * i)), ...ARROW_WORDS.map(({ word }) => arrow({ text: word }))];
    const legend = legendFor(board, measure);
    expect(new Set(legend.map((o) => o.id)).size).toBe(1 + 2 * 14);
    expect(new Set(legend.map((o) => JSON.stringify(o.groups))).size).toBe(1);
    for (const o of legend) expect(checkedObject(JSON.parse(JSON.stringify(o)))).toEqual(o);
    const around = boundsOf(board, measure)!;
    const box = boundsOf(legend, measure)!;
    expect(box.x).toBeCloseTo(around.x);
    expect(box.y).toBeCloseTo(around.y + around.h + 40);
  });

  it("is empty without a meaning: Only plain shapes", () => {
    expect(legendFor([], measure)).toEqual([]);
    expect(legendFor([shape("rect"), shape("diamond"), arrow({ text: "asks" })], measure)).toEqual([]);
  });

  it("takes a word only as the whole text on the line of a connector with a head", () => {
    const words = (o: BoardObject) => meaningsIn([o]).words.map((w) => w.word);
    expect(words(arrow({ text: "Reads " }))).toEqual(["reads"]);
    expect(words(line({ text: "calls", startHead: "arrow" }))).toEqual(["calls"]);
    expect(words(line({ text: "calls" }))).toEqual([]);
    expect(words(arrow({ text: "reads twice" }))).toEqual([]);
    expect(words(arrow({ startText: "yes" }))).toEqual([]);
  });
});

it("every meaning and word has its own sentence and an example with it", () => {
  const says = [...MEANINGS, ...ARROW_WORDS].map((m) => m.says);
  expect(new Set(says).size).toBe(14);
  for (const s of says) expect(s).toMatch(/^[A-Z].*[^.]$/);
  for (const m of MEANINGS) expect(exampleOfShape(m).map((o) => o.type === "shape" && entryOf(o))).toEqual([m.kind]);
  for (const w of ARROW_WORDS) expect(meaningsIn(exampleOfWord(w)).words).toEqual([w]);
});
