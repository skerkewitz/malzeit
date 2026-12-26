// The fill and the outline of a frame (frames spec, "The fill of a frame", "The outline of a frame"), without a browser: how one is
// read, drawn, changed, copied and shown in the controls.
import { describe, expect, it } from "vitest";
import { restyledObject, styleAfter, type StyleChanges } from "../src/engine/commands";
import { pasteStyle, styleOf, type StyleAttribute } from "../src/engine/copiedStyle";
import { EXPORT_MARGIN, exportArea, toSvg } from "../src/engine/export";
import { readStored } from "../src/engine/format";
import { EDGE_COLOR, frameLineWidth } from "../src/engine/frameLook";
import { definitionOf } from "../src/engine/objects";
import { onTitle, titleBox } from "../src/engine/objects/frame";
import { scaled } from "../src/engine/scale";
import { DEFAULT_STYLE } from "../src/engine/style";
import type { BoardObject, FrameObject, ShapeObject } from "../src/engine/types";
import { inspectorRows } from "../src/ui/inspectorRows";
import { barStyle, barTargets, objectsStyle } from "../src/ui/styleChoice";
import { measure } from "./fakeToolContext";

const RED = "#e03131";
const DARK = "#1e1e1e";
const gradient = { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, DARK]] } as NonNullable<ShapeObject["gradient"]>;
const plain: FrameObject = { id: "f", type: "frame", x: 100, y: 100, w: 400, h: 300, name: "Lanes" };
const frame = (more: Partial<FrameObject> = {}): FrameObject => ({ ...plain, ...more });
const thick = frame({ color: RED, width: 24, outline: "dashed" });
const rect: ShapeObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 60, color: RED, width: 6 };
const line: BoardObject = { id: "c", type: "connector", x1: 0, y1: 0, x2: 200, y2: 0, color: DARK, width: 3 };

const after = (o: BoardObject, ...changes: StyleChanges[]) => changes.reduce(restyledObject, o);

describe("a frame that is read", () => {
  it("is without what every new frame has", () => {
    expect(readStored({ ...plain, fill: "#FFFFFF", outline: "solid" })).toEqual(plain);
    expect(readStored({ ...plain, fill: "#ffffff80" })).toEqual(frame({ fill: "#ffffff80" }));
  });

  it("has a width as soon as it has a colour or a line style, whoever took the width away", () => {
    expect(readStored({ ...plain, color: RED })).toEqual(frame({ color: RED, width: 1 }));
    expect(readStored({ ...plain, outline: "dotted" })).toEqual(frame({ outline: "dotted", width: 1 }));
    expect(readStored({ ...plain, outline: "none" })).toEqual(frame({ outline: "none" }));
  });
});

describe("a change of a frame's style", () => {
  it("gives it a fill and leaves its edge thin", () => {
    expect(after(plain, { fill: DARK })).toEqual(frame({ fill: DARK }));
    expect(after(plain, { fill: null })).toEqual(frame({ fill: "none" }));
    expect(after(frame({ fill: "none" }), { fill: "#ffffff" })).toEqual(plain);
    expect(after(plain, { gradient: { kind: "linear" } })).toMatchObject({ gradient: { kind: "linear" } });
    expect(after(frame({ fill: RED, gradient }), { fill: null })).toEqual(frame({ fill: "none" }));
  });

  it("makes the edge an outline with a width, whatever of it is picked", () => {
    expect(after(plain, { color: RED })).toEqual(frame({ color: RED, width: 1 }));
    expect(after(plain, { width: 6 })).toEqual(frame({ width: 6 }));
    expect(after(plain, { width: 1 })).toEqual(frame({ width: 1 }));
    expect(after(plain, { outline: "dashed" })).toEqual(frame({ outline: "dashed", width: 1 }));
    expect(after(plain, { outline: "solid" })).toEqual(frame({ width: 1 }));
    expect(after(plain, { outlined: true })).toEqual(frame({ width: 1 }));
    expect(after(thick, { outlined: true })).toEqual(thick);
  });

  it("brings the thin edge back, and leaves shapes alone", () => {
    expect(after(thick, { thin: true })).toEqual(plain);
    expect(after(frame({ outline: "none", fill: DARK }), { thin: true })).toEqual(frame({ fill: DARK }));
    expect(after(rect, { thin: true })).toEqual(rect);
  });

  it("never takes away both the fill and the outline", () => {
    expect(after(frame({ fill: "none" }), { outline: "none" })).toEqual(frame({ fill: "none" }));
    expect(after(plain, { outline: "none" }, { fill: null })).toEqual(frame({ outline: "none" }));
    expect(after(thick, { outline: "none" }, { outlined: true })).toEqual(frame({ color: RED, width: 24 }));
  });

  it("is for frames alone: new objects stay as they are", () => {
    const changes: StyleChanges = { fill: DARK, color: RED, width: 12 };
    expect(styleAfter(DEFAULT_STYLE, changes, new Set(["frame"]))).toEqual(DEFAULT_STYLE);
    expect(styleAfter(DEFAULT_STYLE, changes, new Set(["frame", "shape"]))).toMatchObject({ color: RED });
  });
});

describe("how a frame is drawn", () => {
  const svg = (o: FrameObject) => toSvg([o], measure, (size) => size * 0.8, "transparent")!;

  it("is white with a thin edge until it is given something else", () => {
    expect(svg(plain)).toMatch(new RegExp(`<rect[^>]*fill="#ffffff"[^>]*stroke="${EDGE_COLOR}"[^>]*stroke-width="1"`));
  });

  it("has its fill and its outline", () => {
    expect(svg(frame({ fill: DARK }))).toMatch(new RegExp(`fill="${DARK}"[^>]*stroke="${EDGE_COLOR}"`));
    expect(svg(frame({ fill: "none" }))).toMatch(/<rect[^>]*fill="none"/);
    expect(svg(frame({ fill: DARK, outline: "none" }))).not.toContain(EDGE_COLOR);
    expect(svg(frame({ ...thick, gradient }))).toContain("linearGradient");
    expect(svg(thick)).toMatch(new RegExp(`stroke="${RED}"[^>]*stroke-width="24"[^>]*stroke-dasharray`));
  });

  it("has a line when two people took both away", () => {
    expect(svg(frame({ fill: "none", outline: "none" }))).toContain(`stroke="${EDGE_COLOR}"`);
    expect(frameLineWidth(frame({ fill: "none", outline: "none", width: 8 }))).toBe(8);
    expect(frameLineWidth(frame({ outline: "none", width: 8 }))).toBe(0);
  });

  it("takes the room of a thick outline, with the title above it", () => {
    expect(definitionOf(plain).halfWidth(plain)).toBe(0);
    expect(definitionOf(thick).halfWidth(thick)).toBe(12);
    expect(exportArea([thick], measure)!.x).toBe(100 - 12 - EXPORT_MARGIN);
    expect(titleBox(thick, measure, 1)!.y).toBe(titleBox(plain, measure, 1)!.y - 12);
    const at = titleBox(thick, measure, 1)!;
    expect(onTitle(thick, at.x + 2, at.y + 2, measure, 1)).toBe(true);
  });

  it("is scaled with its outline, and the thin edge stays", () => {
    const twice = (o: FrameObject) => scaled([o], { x: 0, y: 0 }, 2, measure)[0] as FrameObject;
    expect(twice(thick).width).toBe(48);
    expect(twice(plain)).not.toHaveProperty("width");
  });
});

describe("the style of a frame that is copied", () => {
  const pasted = (source: BoardObject, target: BoardObject, only?: StyleAttribute[]) => {
    const op = pasteStyle([target], new Set([target.id]), styleOf([source])!, { measure, resized: (_, o) => o }, only);
    return op?.kind === "update" ? op.items[0].after : target;
  };

  it("goes from a shape to a frame and back", () => {
    expect(pasted({ ...rect, fill: DARK, outline: "dashed" }, plain)).toEqual(frame({ fill: DARK, color: RED, width: 6, outline: "dashed" }));
    expect(pasted(frame({ ...thick, fill: DARK, gradient }), rect)).toMatchObject({ fill: DARK, gradient, color: RED, width: 24, outline: "dashed" });
  });

  it("holds the thin edge, which only frames take", () => {
    const blue = frame({ fill: "#a5d8ff" });
    expect(pasted(blue, thick)).toEqual(blue);
    expect(pasted(blue, rect)).toMatchObject({ fill: "#a5d8ff", color: RED, width: 6 });
    expect(pasted(blue, line)).toEqual(line);
  });

  it("leaves something of a frame to be seen", () => {
    expect(pasted(rect, frame({ outline: "none" }))).toEqual(frame({ fill: "none", color: RED, width: 6 }));
    expect(pasted(rect, frame({ outline: "none" }), ["fill"])).toEqual(frame({ outline: "none" }));
    expect(pasted(frame({ fill: DARK, outline: "none" }), frame({ fill: "none" }), ["dash"])).toEqual(frame({ fill: "none" }));
  });
});

describe("the controls of a frame", () => {
  const says = (...objects: BoardObject[]) => inspectorRows(objectsStyle(objects), objects).map((r) => `${r.name} ${r.value}`);

  it("say Thin until the outline has a width", () => {
    expect(says(plain)).toEqual(["Fill #ffffff", "Outline Thin", "Stroke Thin"]);
    expect(says(thick)).toEqual(["Fill #ffffff", `Outline ${RED}`, "Stroke 24"]);
    expect(says(frame({ fill: "none" }), thick)).toEqual(["Fill None, #ffffff", `Outline Thin, ${RED}`, "Stroke Thin, 24"]);
    expect(says(frame({ outline: "none" }))).toEqual(["Fill #ffffff", "Outline None"]);
  });

  it("offer None for one while there is the other", () => {
    expect(objectsStyle([plain]).area).toMatchObject({ edge: "thin", canLackOutline: true, canLackFill: true, onlyFrames: true });
    expect(objectsStyle([frame({ fill: "none" })]).area).toMatchObject({ canLackOutline: false, canLackFill: true });
    expect(objectsStyle([frame({ outline: "none" })]).area).toMatchObject({ edge: "none", canLackOutline: true, canLackFill: false });
    expect(objectsStyle([rect]).area).toMatchObject({ canLackFill: true, frames: false });
    expect(objectsStyle([plain, rect])).toMatchObject({ color: null, width: null, area: { edge: null, onlyFrames: false } });
  });

  it("leave frames out in the quick bar when there is something else", () => {
    expect(barTargets([thick, rect])).toEqual([rect]);
    expect(barTargets([thick])).toEqual([thick]);
    expect(barStyle([plain, rect])).toMatchObject({ kind: "line", color: RED, width: 6, onlyShapes: false });
    expect(barStyle([plain])).toMatchObject({ kind: null, area: { onlyFrames: true, fill: "#ffffff" } });
  });
});
