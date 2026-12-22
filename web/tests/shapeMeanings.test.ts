// Shapes with a meaning, and the forms person and document (shape-meanings spec, ADR-6HXYHFKM).
import { describe, expect, it } from "vitest";
import { boxOf, pointInLoop } from "../src/engine/box";
import { checkedObject, parseBoard, serializeBoard } from "../src/engine/format";
import { entryOf, grownHeight, isShapeKind, kindOf, MAX_RADIUS, meaningOf, SHAPE_KINDS, SHAPE_MEANINGS, shapePolygon, textArea } from "../src/engine/shapes";
import { reradiused, reshaped } from "../src/engine/style";
import type { ShapeEntry, ShapeObject } from "../src/engine/types";

const base: ShapeObject = { id: "a", type: "shape", shape: "rect", x: 100, y: 100, w: 200, h: 100, color: "#1e1e1e", width: 3 };
const entries = SHAPE_MEANINGS.flatMap((m) => m.shapes.map((s) => s.kind));
const made = (kind: ShapeEntry, from: ShapeObject = base) => reshaped(from, kind) as ShapeObject;
const sizes = [[200, 100], [80, 200], [600, 40], [30, 30], [160, 160]] as const;

describe("shapes with a meaning", () => {
  it("have the form of their meaning and keep it: Draw each meaning", () => {
    expect(Object.fromEntries(entries.map((kind) => [kind, made(kind)]))).toEqual({
      start: { ...base, radius: MAX_RADIUS, meaning: "start" },
      step: { ...base, radius: 16, meaning: "step" },
      decision: { ...base, shape: "diamond", meaning: "decision" },
      person: { ...base, shape: "person" },
      system: { ...base, meaning: "system" },
      store: { ...base, shape: "cylinder", meaning: "store" },
      document: { ...base, shape: "document" },
    });
    for (const kind of entries) expect(entryOf(made(kind)), kind).toBe(kind);
  });

  it("are no kinds the board holds, but for person and document", () => {
    for (const kind of entries) {
      expect(isShapeKind(kind), kind).toBe(kind === "person" || kind === "document");
      expect(isShapeKind(kindOf(kind)), kind).toBe(true);
    }
  });

  it("lose it with every plain shape, also one of the same form", () => {
    for (const kind of entries) {
      for (const plain of SHAPE_KINDS) {
        const after = made(plain.kind, made(kind));
        expect(after, `${kind} to ${plain.kind}`).not.toHaveProperty("meaning");
        expect(entries, `${kind} to ${plain.kind}`).not.toContain(entryOf(after));
      }
    }
    expect(entryOf(made("diamond", made("ellipse", made("decision"))))).toBe("diamond");
  });

  it("lose it with other corners, and keep it with the same: Other corners", () => {
    expect(reradiused(made("step"), 24)).toEqual({ ...base, radius: 24 });
    expect(reradiused(made("step"), [0, null, null, null])).toEqual({ ...base, radius: [0, 16, 16, 16] });
    expect(reradiused(made("system"), 8)).toEqual({ ...base, radius: 8 });
    expect(reradiused(made("step"), 16)).toEqual(made("step"));
  });

  it("turn into each other, and stop keeping proportions where a rectangle does", () => {
    expect(made("step", made("start"))).toEqual(made("step"));
    const square = { ...base, h: 200, keepRatio: true } as const;
    for (const kind of ["start", "step", "system"] as const) expect(made(kind, square), kind).not.toHaveProperty("keepRatio");
    for (const kind of ["decision", "store", "person", "document"] as const) expect(made(kind, square).keepRatio, kind).toBe(true);
    expect(entryOf({ ...made("system"), h: 200, keepRatio: true })).toBe("system");
  });

  it("count only with the form of the meaning: A meaning and a form at the same moment", () => {
    expect(entryOf({ ...made("decision"), shape: "ellipse" })).toBe("ellipse");
    expect(entryOf({ ...made("step"), radius: 8 })).toBe("roundrect");
    expect(entryOf({ ...made("system"), radius: 16 })).toBe("roundrect");
    expect(meaningOf({ ...made("person"), meaning: "store" })).toBeNull();
    // Only rectangles draw a radius, so one left on another form does not matter.
    expect(entryOf({ ...made("decision"), radius: 8 })).toBe("decision");
  });
});

describe("meanings in files (board-files spec, 'Meanings of shapes in a file')", () => {
  it("come back: Meanings come back", () => {
    const objects = entries.map((kind, i) => ({ ...made(kind), id: `s${i}` }));
    expect(parseBoard(serializeBoard(objects))).toEqual({ objects, pictures: [] });
  });

  it("are kept beside another form, and refused when unknown", () => {
    const stale = { ...base, shape: "ellipse", meaning: "decision" };
    expect(checkedObject(stale)).toEqual(stale);
    for (const meaning of ["queue", "person", "toString", "", 1, null]) expect(checkedObject({ ...base, meaning }), String(meaning)).toBeNull();
  });

  it("are none in a file of format 15: An old diamond", () => {
    const diamond = { ...base, shape: "diamond" as const };
    expect(parseBoard(JSON.stringify({ malzeit: 15, objects: [diamond] }))).toEqual({ objects: [diamond], pictures: [] });
    expect(entryOf(diamond)).toBe("diamond");
  });
});

describe.each(["person", "document"] as const)("the form %s", (kind) => {
  it.each(sizes)("fills its box and holds its text area at %i x %i", (w, h) => {
    const o: ShapeObject = { ...base, shape: kind, w, h };
    const { outline } = shapePolygon(o);
    const box = boxOf(outline);
    for (const [is, wanted] of [[box.x, 100], [box.y, 100], [box.w, w], [box.h, h]]) expect(Math.abs(is - wanted)).toBeLessThan(0.5);
    const a = textArea(o);
    if (w < 60 || h < 60) return; // The margins alone fill a shape this small.
    for (const [x, y] of [[a.x, a.y], [a.x + a.w, a.y], [a.x + a.w, a.y + a.h], [a.x, a.y + a.h]]) expect(pointInLoop(x, y, outline), `${x}, ${y}`).toBe(true);
  });

  it("grows with its text", () => {
    const o: ShapeObject = { ...base, shape: kind, fit: "grow", text: "word ".repeat(40) };
    expect(grownHeight(o, (line, size) => line.length * size * 0.5)).toBeGreaterThan(200);
  });
});
