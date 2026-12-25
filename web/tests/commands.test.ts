import { describe, expect, it } from "vitest";
import { applyOp, Board, type Op } from "../src/engine/board";
import { add, canSwapHeads, label, remove, replaceAll, restyle, styleAfter, styledKind, swapHeads, type StyledKind, type StyleChanges } from "../src/engine/commands";
import { TEXT_SIZES } from "../src/engine/shapes";
import { COLORS, DEFAULT_STYLE, NOTE_COLORS } from "../src/engine/style";
import type { BoardObject } from "../src/engine/types";
import { box, measure, segment } from "./fakeToolContext";

const RED = COLORS[1].value;
const note = (id: string): BoardObject => ({ id, type: "note", x: 0, y: 0, w: 160, h: 160, text: "", color: NOTE_COLORS[0].value });

function after(objects: BoardObject[], op: Op | null): BoardObject[] {
  const out = [...objects];
  if (op) applyOp(out, op);
  return out;
}

describe("label", () => {
  it("puts the text on the line of the connectors that are not locked, as one operation", () => {
    const objects = [segment("a", 0, 0, 100, 0), { ...segment("b", 0, 9, 100, 9), text: "no", startText: "1", textAt: 0.3 } as BoardObject, { ...segment("c", 0, 0, 9, 9), locked: true } as BoardObject, box("d", 0, 0)];
    const op = label(objects, new Set(["a", "b", "c", "d"]), "reads");
    expect(op).toMatchObject({ kind: "update", items: [{ after: { id: "a", text: "reads" } }, { after: { id: "b", text: "reads", startText: "1", textAt: 0.3 } }] });
  });

  it("gives nothing for the text that is there", () => {
    expect(label([{ ...segment("a", 0, 0, 100, 0), text: "no" } as BoardObject], new Set(["a"]), "no")).toBeNull();
  });
});

describe("swapHeads", () => {
  const arrow = (id: string, more: object = {}): BoardObject => ({ ...segment(id, 0, 0, 100, 0), endHead: "arrow", ...more }) as BoardObject;

  it("swaps the heads of each connector and leaves the rest of it as it is", () => {
    const rest = { dash: "dashed", route: "curve", via: [{ t: 0.5, dx: 0, dy: 20 }], start: { id: "d", fx: 0.5, fy: 0.5, exact: true }, text: "a", startText: "b", endText: "c", textAt: 0.3, ends: "flat" };
    const objects = [arrow("a", rest), arrow("b", { startHead: "diamond", endHead: "circle" }), box("d", 0, 0)];
    const op = swapHeads(objects, new Set(["a", "b", "d"]));
    expect(op).toMatchObject({ kind: "update", items: [{ after: { id: "a" } }, { after: { id: "b" } }] });
    const out = after(objects, op);
    expect(out[0]).toEqual({ ...objects[0], startHead: "arrow", endHead: "none" });
    expect(out[1]).toEqual({ ...objects[1], startHead: "circle", endHead: "diamond" });
  });

  it("leaves locked connectors and those with two equal heads as they are", () => {
    const objects = [arrow("a", { locked: true }), segment("b", 0, 0, 9, 9), arrow("c", { startHead: "arrow" })];
    expect(swapHeads(objects, new Set(["a", "b", "c"]))).toBeNull();
  });

  it("is offered for connectors alone, when one of them has two different heads", () => {
    const line = segment("l", 0, 0, 9, 9);
    expect(canSwapHeads([line, arrow("a")])).toBe(true);
    expect(canSwapHeads([line, arrow("a", { startHead: "arrow" })])).toBe(false);
    expect(canSwapHeads([arrow("a"), box("d", 0, 0)])).toBe(false);
    expect(canSwapHeads([])).toBe(false);
  });
});

describe("restyle", () => {
  it("changes only the given objects, and only those that take the style", () => {
    const objects = [box("a", 0, 0), box("b", 0, 0), note("n")];
    const out = after(objects, restyle(objects, new Set(["a", "n"]), { color: RED, fill: "#ffffff" }, measure));
    expect(out[0]).toMatchObject({ color: RED, fill: "#ffffff" });
    expect(out[1]).toBe(objects[1]);
    expect(out[2]).toBe(objects[2]);
  });

  it("gives several changes as one operation", () => {
    const objects = [segment("l", 0, 0, 100, 0)];
    const op = restyle(objects, new Set(["l"]), { color: RED, connector: { endHead: "triangle" } }, measure);
    expect(op).toMatchObject({ kind: "update", items: [{ after: { color: RED, endHead: "triangle" } }] });
  });

  it("gives nothing when nothing changes", () => {
    const objects = [{ ...box("a", 0, 0), color: RED } as BoardObject];
    expect(restyle(objects, new Set(["a"]), { color: RED }, measure)).toBeNull();
    expect(restyle(objects, new Set(), { color: COLORS[0].value }, measure)).toBeNull();
  });

  it("keeps a growing shape as tall as its text needs", () => {
    const objects = [{ ...box("a", 0, 0, 100, 40), text: "one two three four five", fit: "grow" } as BoardObject];
    const [out] = after(objects, restyle(objects, new Set(["a"]), { textSize: TEXT_SIZES[TEXT_SIZES.length - 1] }, measure));
    expect(out.type === "shape" && out.h).toBeGreaterThan(40);
  });
});

describe("styleAfter", () => {
  const next = (changes: StyleChanges, ...of: StyledKind[]) => styleAfter(DEFAULT_STYLE, changes, new Set(of));

  it("takes over what new objects start with, checked and rounded as on objects", () => {
    expect(next({ width: 4.04 })).toEqual({ ...DEFAULT_STYLE, width: 4 });
    expect(next({ fill: "#FFEC99" })).toEqual({ ...DEFAULT_STYLE, fill: "#ffec99" });
    expect(next({ outline: "dashed", shapeKind: "ellipse" })).toEqual({ ...DEFAULT_STYLE, outline: "dashed", shapeKind: "ellipse" });
    expect(next({ connector: { route: "elbow" } })).toEqual({ ...DEFAULT_STYLE, connector: { ...DEFAULT_STYLE.connector, route: "elbow" } });
    expect(styleAfter({ ...DEFAULT_STYLE, fill: "#ffec99" }, { fill: null }, new Set()).fill).toBeNull();
  });

  it("keeps the colour of notes apart from that of lines, whatever they are", () => {
    expect(next({ color: RED })).toEqual({ ...DEFAULT_STYLE, color: RED });
    expect(next({ noteColor: NOTE_COLORS[1].value })).toEqual({ ...DEFAULT_STYLE, noteColor: NOTE_COLORS[1].value });
    expect(next({ color: NOTE_COLORS[1].value }).color).toBe(NOTE_COLORS[1].value);
    expect(next({ color: "red", noteColor: "#12" })).toEqual(DEFAULT_STYLE);
  });

  it("keeps the highlighter's colour and width apart from those of all other lines (highlighter spec)", () => {
    const mark = { highlightColor: RED, highlightWidth: 16 };
    expect(next({ color: RED, width: 16 }, "highlight")).toEqual({ ...DEFAULT_STYLE, ...mark });
    expect(next({ color: RED, width: 16 }, "highlight", "note")).toEqual({ ...DEFAULT_STYLE, ...mark });
    for (const type of ["stroke", "connector", "shape", "text"] as const) {
      expect(next({ color: RED, width: 16 }, type)).toEqual({ ...DEFAULT_STYLE, color: RED, width: 16 });
      expect(next({ color: RED, width: 16 }, type, "highlight")).toEqual({ ...DEFAULT_STYLE, ...mark, color: RED, width: 16 });
    }
    // Each within its own limits.
    expect(next({ width: 120 }, "stroke", "highlight")).toMatchObject({ highlightWidth: 120, width: 50 });
    expect(styledKind({ id: "s", type: "stroke", points: [0, 0], color: RED, width: 3 })).toBe("stroke");
    // Each within its own limits.
    expect(next({ width: 120 }, "stroke", "highlight")).toMatchObject({ highlightWidth: 120, width: 50 });
    expect(styledKind({ id: "s", type: "stroke", points: [0, 0], color: RED, width: 3, highlight: true })).toBe("highlight");
  });

  it("keeps Markdown for notes apart from Markdown for the others", () => {
    expect(next({ markdown: false }, "note")).toEqual({ ...DEFAULT_STYLE, noteMarkdown: false });
    for (const type of ["shape", "connector", "text"] as const) expect(next({ markdown: false }, type)).toEqual({ ...DEFAULT_STYLE, textMarkdown: false });
    expect(next({ markdown: false }, "note", "shape")).toEqual({ ...DEFAULT_STYLE, noteMarkdown: false, textMarkdown: false });
  });

  it("keeps a text size for each kind that got it, and for no other", () => {
    const textSize = TEXT_SIZES[0] + 20.04;
    const size = TEXT_SIZES[0] + 20;
    expect(next({ textSize }, "text")).toEqual({ ...DEFAULT_STYLE, textSize: size });
    expect(next({ textSize }, "shape")).toEqual({ ...DEFAULT_STYLE, shapeTextSize: size });
    expect(next({ textSize }, "connector")).toEqual({ ...DEFAULT_STYLE, connectorTextSize: size });
    expect(next({ textSize }, "shape", "note", "connector")).toEqual({ ...DEFAULT_STYLE, shapeTextSize: size, connectorTextSize: size });
    expect(next({ textSize }, "note")).toBe(DEFAULT_STYLE);
  });

  it("gives the same style for what belongs to the objects alone, for no change and for wrong values", () => {
    for (const changes of [{ radius: 12, textFit: "grow", textAlign: "left", keepRatio: true }, { width: 3, color: DEFAULT_STYLE.color }, { color: "red", width: NaN, fill: "none", outline: "wavy", shapeKind: "star9", textSize: NaN }]) {
      expect(next(changes as StyleChanges, "shape", "text", "connector")).toBe(DEFAULT_STYLE);
    }
  });
});

describe("remove, add and replaceAll", () => {
  it("removes the given objects, and undo puts them back in their places", () => {
    const board = new Board();
    board.replace([box("a", 0, 0), box("b", 0, 0), box("c", 0, 0)]);
    board.commit(remove(board.objects, new Set(["a", "c", "gone"]))!);
    expect(board.objects.map((o) => o.id)).toEqual(["b"]);
    board.undo();
    expect(board.objects.map((o) => o.id)).toEqual(["a", "b", "c"]);
  });

  it("gives nothing for objects that are not there or none to add", () => {
    expect(remove([box("a", 0, 0)], new Set(["b"]))).toBeNull();
    expect(add([box("a", 0, 0)], [])).toBeNull();
  });

  it("adds on top, in order", () => {
    const objects = [box("a", 0, 0)];
    expect(after(objects, add(objects, [box("b", 0, 0), box("c", 0, 0)])).map((o) => o.id)).toEqual(["a", "b", "c"]);
  });

  it("replaces everything as one step", () => {
    const board = new Board();
    board.replace([box("a", 0, 0), box("b", 0, 0)]);
    board.commit(replaceAll(board.objects, [box("c", 0, 0)]));
    expect(board.objects.map((o) => o.id)).toEqual(["c"]);
    board.undo();
    expect(board.objects.map((o) => o.id)).toEqual(["a", "b"]);
  });
});
