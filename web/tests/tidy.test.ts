import { describe, expect, it } from "vitest";
import { applyOp, type Op } from "../src/engine/board";
import { DEFAULT_RECOGNITION } from "../src/engine/recognize";
import { arrowFrom, tidy } from "../src/engine/tidy";
import type { BoardObject, ConnectorObject, Stroke } from "../src/engine/types";

/** A stroke along `path`, sampled every 4 units with a little wobble. */
function stroke(id: string, path: [number, number][]): Stroke {
  let s = 7;
  const r = () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return (s / 2 ** 32) * 2 - 1;
  };
  const points: number[] = [...path[0]];
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 4));
    for (let k = 1; k <= n; k++) points.push(ax + ((bx - ax) * k) / n + r(), ay + ((by - ay) * k) / n + r());
  }
  return { id, type: "stroke", points, color: "#1971c2", width: 3 };
}

const box = stroke("box", [[100, 100], [300, 100], [300, 220], [100, 220], [100, 104]]);
const ring = stroke(
  "ring",
  Array.from({ length: 37 }, (_, k): [number, number] => [500 + 80 * Math.cos((k * Math.PI) / 18), 200 + 60 * Math.sin((k * Math.PI) / 18)]),
);
const word = stroke("word", [[100, 400], [110, 380], [120, 400], [130, 380], [140, 400]]);
const line: ConnectorObject = { id: "line", type: "connector", x1: 100, y1: 600, x2: 500, y2: 600, color: "#1e1e1e", width: 3 };
const head = stroke("head", [[470, 580], [501, 601], [470, 622]]);
const note: BoardObject = { id: "note", type: "note", x: 700, y: 500, w: 200, h: 200, text: "", color: "#ffec99" };
const board: BoardObject[] = [box, note, ring, word, line, head];

const run = (selected: string[]) => tidy(board, new Set(selected), 1, DEFAULT_RECOGNITION, (l) => l);

function after(op: Op | null): BoardObject[] {
  const objects = structuredClone(board);
  if (op) applyOp(objects, op);
  return objects;
}

describe("tidy", () => {
  it("leaves the strokes of the highlighter, also at the end of a line (highlighter spec)", () => {
    const marks = [box, line, head].map((o) => (o.type === "stroke" ? { ...o, highlight: true as const } : o));
    expect(tidy(marks, new Set(["box", "line", "head"]), 1, DEFAULT_RECOGNITION, (l) => l).op).toBeNull();
  });

  it("turns strokes that look like shapes into them, in place, and leaves the rest", () => {
    const { op, selection } = run(["box", "note", "ring", "word"]);
    const objects = after(op);
    expect(objects.map((o) => (o.type === "shape" ? o.shape : o.type))).toEqual(["rect", "note", "ellipse", "stroke", "connector", "stroke"]);
    expect(objects[0]).toMatchObject({ type: "shape", shape: "rect", color: "#1971c2", width: 3 });
    // Without fill and with a solid outline (shape-recognition spec, "Strokes become shapes").
    for (const key of ["fill", "outline", "text"]) expect(objects[0]).not.toHaveProperty(key);
    // The new shapes and the unchanged objects are selected, in drawing order.
    expect(selection).toEqual([objects[0].id, "note", objects[2].id, "word"]);
  });

  it("makes a selected line and a head at its end one arrow", () => {
    const { op, selection } = run(["line", "head"]);
    const objects = after(op);
    expect(objects.map((o) => o.type)).toEqual(["stroke", "note", "stroke", "stroke", "connector"]);
    expect(objects[4]).toMatchObject({ endHead: "arrow" });
    expect(objects[4]).toMatchObject({ x1: 100, x2: 500 });
    expect(selection).toEqual([objects[4].id]);
  });

  it("leaves a head alone when its line is not selected", () => {
    expect(run(["head"]).op).toBeNull();
  });

  it("changes nothing when nothing looks like a shape", () => {
    const { op, selection } = run(["word", "note"]);
    expect(op).toBeNull();
    expect(selection).toEqual(["word", "note"]);
  });

  it("binds the ends of a new line with the given function", () => {
    const straight = stroke("straight", [[100, 800], [400, 820]]);
    const { op } = tidy([straight], new Set(["straight"]), 1, DEFAULT_RECOGNITION, (l) => ({ ...l, end: { id: "note", fx: 0, fy: 0.5 } }));
    const objects: BoardObject[] = [straight];
    applyOp(objects, op!);
    expect(objects[0]).toMatchObject({ type: "connector", end: { id: "note" } });
  });

  it("finds the head at the end of a line as it was drawn, wherever the function puts that end", () => {
    const objects: BoardObject[] = [stroke("shaft", [[100, 800], [390, 800]]), stroke("tip", [[345, 780], [373, 800], [345, 822]])];
    const { op } = tidy(objects, new Set(["shaft", "tip"]), 1, DEFAULT_RECOGNITION, (l) => ({ ...l, x2: 402 }));
    applyOp(objects, op!);
    expect(objects).toMatchObject([{ type: "connector", endHead: "arrow", x2: 402 }]);
  });
});

describe("tidy, lines with corners", () => {
  it("makes an L a line through its corner, and an L with a head at its end an arrow with that corner", () => {
    const ell = stroke("ell", [[100, 100], [100, 300], [400, 300]]);
    const tip = stroke("tip", [[370, 278], [401, 301], [370, 324]]);
    const objects: BoardObject[] = [ell, tip];
    const alone = tidy(objects, new Set(["ell"]), 1, DEFAULT_RECOGNITION, (l) => l);
    const lined = structuredClone(objects);
    applyOp(lined, alone.op!);
    expect(lined[0]).toMatchObject({ type: "connector", via: [expect.anything()] });
    expect(lined[0]).not.toHaveProperty("endHead");
    const both = tidy(objects, new Set(["ell", "tip"]), 1, DEFAULT_RECOGNITION, (l) => l);
    const arrowed = structuredClone(objects);
    applyOp(arrowed, both.op!);
    expect(arrowed).toHaveLength(1);
    expect(arrowed[0]).toMatchObject({ type: "connector", endHead: "arrow", via: [expect.anything()] });
  });
});

describe("arrowFrom", () => {
  it("turns the control points round with a line whose head was drawn at its start", () => {
    const line: ConnectorObject = { id: "l", type: "connector", x1: 0, y1: 0, x2: 200, y2: 0, color: "#1971c2", width: 3, via: [{ t: 0.25, dx: 0, dy: 40 }] };
    expect(arrowFrom(line, "start", "a")).toMatchObject({ x1: 200, x2: 0, endHead: "arrow", via: [{ t: 0.75, dx: 0, dy: 40 }] });
    expect(arrowFrom(line, "end", "a").via).toEqual(line.via);
  });

  it("keeps each text of a line it turns round where it is on the board (connector-text spec, 'Texts follow the connector')", () => {
    const line: ConnectorObject = { id: "l", type: "connector", x1: 0, y1: 0, x2: 200, y2: 0, color: "#1e1e1e", width: 3, startText: "1", text: "reads", textAt: 0.75, markdown: true };
    const turned = arrowFrom(line, "start", "a");
    expect(turned).toMatchObject({ endText: "1", text: "reads", textAt: 0.25, markdown: true });
    expect(turned).not.toHaveProperty("startText");
    expect(arrowFrom(line, "end", "a")).toMatchObject({ startText: "1", text: "reads", textAt: 0.75 });
  });
});
