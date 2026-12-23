// Whether long lines of code wrap or are cut off (formatted-text spec, "Long lines of code").
import { describe, expect, it } from "vitest";
import { restyle } from "../src/engine/commands";
import { rewrapped, wrapsCode } from "../src/engine/style";
import type { Measure } from "../src/engine/text";
import type { ConnectorObject, NoteObject, ShapeObject, TextObject } from "../src/engine/types";
import { objectsStyle } from "../src/ui/styleChoice";

const measure: Measure = (line, size) => line.length * size * 0.5;
const CODE = "```\n" + "x".repeat(100) + "\n```";
const note: NoteObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: CODE, color: "#ffec99", markdown: true };
const shape: ShapeObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 40, text: CODE, color: "#1e1e1e", width: 2, markdown: true, fit: "grow" };
const line: ConnectorObject = { id: "c", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: "#1e1e1e", width: 2, markdown: true, endText: CODE };
const text: TextObject = { id: "t", type: "text", x: 0, y: 0, text: CODE, size: 24, color: "#1e1e1e", markdown: true };

describe("wrapsCode", () => {
  it("is asked only where a code block shows that lines can be too long for", () => {
    expect([note, shape, line].map(wrapsCode)).toEqual([true, true, true]);
    expect(wrapsCode({ ...note, cutCode: true })).toBe(false);
    const { markdown: _, ...plain } = note;
    expect([text, plain, { ...note, text: "`a`" }].map((o) => wrapsCode(o))).toEqual([null, null, null]);
    expect(wrapsCode({ ...text, w: 200 })).toBe(true);
  });

  it("is what the selected objects share", () => {
    expect(objectsStyle([note, { ...note, text: "a", cutCode: true }]).wrapCode).toEqual({ on: true });
    expect(objectsStyle([shape, { ...line, cutCode: true }]).wrapCode).toEqual({ on: null });
    expect(objectsStyle([text]).wrapCode).toBeNull();
  });
});

describe("rewrapped", () => {
  it("sets and takes away the property, and leaves texts without a width alone", () => {
    const cut = rewrapped(note, false);
    expect(cut).toEqual({ ...note, cutCode: true });
    expect(rewrapped(cut, true)).toEqual(note);
    expect(rewrapped(note, true)).toBe(note);
    expect(rewrapped(text, false)).toBe(text);
    // A width is what a line of code can be too long for.
    expect(rewrapped({ ...text, w: 200 }, false)).toEqual({ ...text, w: 200, cutCode: true });
  });

  it("lets a growing shape grow only for lines that wrap", () => {
    const grownBy = (o: ShapeObject, wrapCode: boolean) => {
      const op = restyle([o], new Set(["s"]), { wrapCode }, measure);
      return op?.kind === "update" ? (op.items[0].after as ShapeObject) : null;
    };
    const wrapping = grownBy({ ...shape, cutCode: true }, true)!;
    expect(wrapping.h).toBeGreaterThan(100);
    expect(grownBy({ ...shape, h: 80 }, false)).toMatchObject({ w: 200, h: 80, cutCode: true });
  });
});
