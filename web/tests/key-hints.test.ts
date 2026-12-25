// The keys a tool names for what is going on (key-hints spec, ADR-6J149YDE) against what the keys do: each
// drag is made with and without each key, and a key is named exactly when something else comes out. A new kind
// of drag does not compile without its hints (SelectTool.dragHints); it belongs in the list below too.
import { describe, expect, it } from "vitest";
import { snapBoxes, type SnapTargets } from "../src/engine/snap";
import { DEFAULT_STYLE, type Style } from "../src/engine/style";
import { MAX_CORNERS } from "../src/engine/polygon";
import { bindTo } from "../src/engine/connectors";
import { EraserTool } from "../src/engine/tools/eraser";
import { givingUp, shownHints, type HintKey } from "../src/engine/tools/keyHints";
import { NoteTool } from "../src/engine/tools/note";
import { PenTool } from "../src/engine/tools/pen";
import { SelectTool } from "../src/engine/tools/select";
import { ShapeTool, type DragKind } from "../src/engine/tools/shape";
import { TextTool } from "../src/engine/tools/text";
import type { DrawingKey, Point, Tool, ToolContext } from "../src/engine/tools/tool";
import type { BoardObject, ConnectorObject, ImageObject, ShapeObject, TextObject } from "../src/engine/types";
import { box, fakeToolContext, measure, pointer, segment, type FakeToolContext } from "./fakeToolContext";

const at = (x: number, y: number): Point => ({ x, y });
const MODIFIERS = { shift: { shiftKey: true }, ctrl: { ctrlKey: true }, command: { metaKey: true }, alt: { altKey: true } } as const;

interface Action {
  objects?: BoardObject[];
  selected?: string[];
  tool: (ctx: ToolContext) => Tool;
  style?: Partial<Style>;
  /** Where the press is, and the ends to try: a key can make a difference at one and not at another. */
  from: Point;
  to: Point[];
  before?: (tool: Tool) => void;
  /** Without anything to snap to, though objects are there. */
  noSnap?: true;
  grid?: true;
  names: HintKey[];
}

const select = (ctx: ToolContext) => new SelectTool(ctx, false);
const drawing = (kind: DragKind) => (ctx: ToolContext) => new ShapeTool(ctx, kind);
const target = box("t", 300, 300) as ShapeObject;
const line = (more: Partial<ConnectorObject> = {}): ConnectorObject => ({ ...(segment("c", 0, 0, 200, 0) as ConnectorObject), ...more });
const text: TextObject = { id: "x", type: "text", x: 0, y: 0, text: "some words to wrap in lines\nand\nmore", size: 24, color: "#000" };
const image: ImageObject = { id: "i", type: "image", x: 0, y: 0, w: 100, h: 100, picture: "p", name: "", description: "" } as ImageObject;
const triangle: ShapeObject = { ...(box("p", 0, 0, 200, 200) as ShapeObject), shape: "polygon", corners: [[0.5, 0], [1, 1], [0, 1]] };
/** Beside the corner of `target`, and in it. */
const BESIDE = [at(296, 303), at(330, 340), at(130, 90)];

const ACTIONS: Record<string, Action> = {
  "a rectangle": { tool: drawing("shape"), from: at(0, 0), to: [at(130, 90)], names: ["shift"] },
  "a rectangle beside another": { objects: [target], tool: drawing("shape"), from: at(0, 0), to: BESIDE, names: ["shift", "ctrl"] },
  "a rectangle on the grid": { grid: true, tool: drawing("shape"), from: at(0, 0), to: [at(133, 91)], names: ["shift", "ctrl"] },
  "a circle": { tool: drawing("shape"), style: { shapeKind: "circle" }, from: at(0, 0), to: [at(130, 90)], names: [] },
  "a square beside a rectangle": { objects: [target], tool: drawing("shape"), style: { shapeKind: "square" }, from: at(0, 0), to: BESIDE, names: ["ctrl"] },
  "a frame, with Circle chosen for shapes": { objects: [target], tool: drawing("frame"), style: { shapeKind: "circle" }, from: at(0, 0), to: BESIDE, names: ["shift", "ctrl"] },
  "a line on an empty board": { tool: drawing("line"), from: at(0, 0), to: [at(130, 20)], names: ["shift"] },
  "a line on the grid": { grid: true, tool: drawing("line"), from: at(0, 0), to: [at(133, 21)], names: ["shift", "ctrl"] },
  "an arrow with an object to stick to": { objects: [target], tool: drawing("arrow"), from: at(0, 0), to: BESIDE, names: ["shift", "ctrl"] },
  "moving an object alone on the board": { objects: [box("a", 0, 0)], selected: ["a"], tool: select, from: at(0, 50), to: [at(130, 90)], names: [] },
  "moving an object": { objects: [box("a", 0, 0), target], selected: ["a"], tool: select, from: at(0, 50), to: [at(196, 345), at(130, 90)], names: ["ctrl"] },
  "resizing a shape": { objects: [box("a", 0, 0), target], selected: ["a"], tool: select, from: at(104, 104), to: BESIDE, names: ["shift", "alt", "ctrl"] },
  "resizing a text, which keeps its proportions": { objects: [text, target], selected: ["x"], tool: select, from: at(328, 90), to: [at(303, 83), at(600, 95)], names: ["ctrl"] },
  "resizing a shape that keeps its proportions, for its line": { objects: [{ ...box("a", 0, 0), keepRatio: true } as BoardObject], selected: ["a"], tool: select, from: at(104, 104), to: [at(130, 120)], names: ["alt"] },
  "resizing an image that keeps its proportions": { objects: [{ ...image, keepRatio: true }], selected: ["i"], tool: select, from: at(104, 104), to: [at(130, 120)], names: [] },
  "resizing the window of a cropped image": { objects: [{ ...image, keepRatio: true, fit: "crop", crop: { x: -10, y: -10, w: 200, h: 200 } }], selected: ["i"], tool: select, from: at(104, 104), to: [at(130, 120)], names: ["alt"] },
  "resizing a frame with something in it": { objects: [{ id: "f", type: "frame", x: 0, y: 0, w: 100, h: 100, name: "" }, { ...box("a", 20, 20, 40, 40), frame: "f" }], selected: ["f"], tool: select, from: at(104, 104), to: [at(130, 120), at(67, 67)], names: ["shift", "alt", "ctrl"] },
  "the side of a text": { objects: [text, target], selected: ["x"], tool: select, from: at(328, 40), to: [at(307, 40), at(200, 40)], names: ["ctrl"] },
  "an end of a line": { objects: [line(), target], selected: ["c"], tool: select, from: at(200, 0), to: BESIDE, names: ["shift", "ctrl"] },
  "an end of a line alone": { objects: [line()], selected: ["c"], tool: select, from: at(200, 0), to: [at(130, 90)], names: ["shift"] },
  "a new control point": { objects: [line(), target], selected: ["c"], tool: select, from: at(100, 0), to: BESIDE, names: [] },
  "the middle segment of an elbow, which has no parallel one": {
    objects: [line({ route: "elbow", x2: 200, y2: 100 }), target], selected: ["c"], tool: select, from: at(100, 50), to: [at(130, 90), at(199, 50)], names: [],
  },
  "a segment of an elbow": {
    objects: [line({ route: "elbow", x2: 200, y2: 100 })], selected: ["c"], tool: select, from: at(50, 0), to: [at(50, 96), at(50, -40)], names: ["ctrl"],
  },
  "a stuck line, bent by its body": {
    objects: [line({ x1: 0, y1: 350, x2: 300, y2: 350, end: bindTo(target, 300, 350, measure) }), target], selected: ["c"], tool: select, from: at(50, 350), to: [at(60, 400)], names: [],
  },
  "a corner of a polygon": { objects: [triangle, target], selected: ["p"], tool: select, from: at(200, 200), to: BESIDE, names: ["ctrl"] },
  "the text of an arrow": { objects: [line({ text: "reads" })], selected: ["c"], tool: select, from: at(100, 0), to: [at(104, 0), at(160, 0)], names: ["ctrl"] },
  "a connector from a dot": { objects: [box("a", 0, 0), target], selected: ["a"], tool: select, from: at(118, 50), to: [...BESIDE, at(330, 90)], names: ["shift", "ctrl"] },
  "a box around objects": { objects: [target], tool: select, from: at(200, 200), to: [at(450, 450)], names: [] },
  "a loop around objects": { objects: [target], tool: (ctx) => new SelectTool(ctx, true), from: at(200, 200), to: [at(450, 450)], names: [] },
  "a pen stroke": { objects: [target], tool: (ctx) => new PenTool(ctx), from: at(0, 0), to: [at(130, 90)], names: [] },
  "erasing": { objects: [target], tool: (ctx) => new EraserTool(ctx), from: at(200, 200), to: [at(330, 300)], names: [] },
};

function start(action: Action): { ctx: FakeToolContext; tool: Tool } {
  const ctx = fakeToolContext(structuredClone(action.objects ?? []));
  ctx.style = () => ({ ...DEFAULT_STYLE, ...action.style });
  ctx.snapTargets = (moving): SnapTargets => ({
    boxes: snapBoxes(ctx.board.objects, moving, { x: -1000, y: -1000, w: 4000, h: 4000 }, 40, measure),
    grid: () => ({ squares: action.grid ? { step: 20, x: 0, y: 0 } : null, lines: { x: [], y: [] }, reach: 0 }),
  });
  for (const id of action.selected ?? []) ctx.selection.add(id);
  return { ctx, tool: action.tool(ctx) };
}

/** What the action leaves when it is dragged to `to` with `keys` held after the press, without the ids of what is new. */
function outcome(action: Action, to: Point, keys: Parameters<typeof pointer>[0] = {}): string {
  const { ctx, tool } = start(action);
  tool.down(action.from, pointer());
  tool.move([at((action.from.x + to.x) / 2, (action.from.y + to.y) / 2)], pointer(keys));
  tool.move([to], pointer(keys));
  tool.up(to, pointer(keys));
  const left = [...ctx.board.objects, ...(tool.previewObjects?.() ?? [])];
  return JSON.stringify([left.map((o) => ({ ...o, id: ctx.board.objects.indexOf(o) })), ctx.selection.size]);
}

/** The keys named while the action is at `to`. */
function named(action: Action, to: Point, keys: Parameters<typeof pointer>[0] = {}): HintKey[] {
  const { tool } = start(action);
  tool.down(action.from, pointer());
  tool.move([to], pointer(keys));
  return (tool.hints?.() ?? []).flatMap((h) => h.keys);
}

describe("the keys of a drag", () => {
  it.each(Object.entries(ACTIONS))("%s: names the keys that change it, and no other", (_name, action) => {
    const matters = Object.entries(MODIFIERS).filter(([, keys]) => action.to.some((to) => outcome(action, to, keys) !== outcome(action, to)));
    const [ctrl, command] = ["ctrl", "command"].map((key) => matters.some(([k]) => k === key));
    expect(command).toBe(ctrl);
    const found = matters.map(([key]) => key).filter((key) => key !== "command");
    expect(found.sort()).toEqual([...action.names].sort());
    for (const to of action.to) {
      expect(named(action, to).sort()).toEqual([...action.names].sort());
      // Holding a key changes nothing about which there are.
      for (const keys of Object.values(MODIFIERS)) expect(named(action, to, keys)).toEqual(named(action, to));
    }
  });

  it.each(Object.entries(ACTIONS))("%s: a key that changes while the pointer rests counts as if it had been so all along", (_name, action) => {
    const names = action.names.filter((key): key is "shift" | "ctrl" | "alt" => key === "shift" || key === "ctrl" || key === "alt");
    // What the engine moves the drag again for (dragAgain).
    expect(start(action).tool.readsKeys === true || names.length === 0).toBe(true);
    for (const key of names) {
      for (const to of action.to) {
        for (const [first, then] of [[{}, MODIFIERS[key]], [MODIFIERS[key], {}]]) {
          const { ctx, tool } = start(action);
          const seen = () => JSON.stringify([...ctx.board.objects, ...(tool.previewObjects?.() ?? [])].map((o) => ({ ...o, id: "" })));
          tool.down(action.from, pointer());
          tool.move([to], pointer(first));
          tool.move([to], pointer(then));
          const other = start(action);
          other.tool.down(action.from, pointer());
          other.tool.move([to], pointer(then));
          expect(seen()).toBe(JSON.stringify([...other.ctx.board.objects, ...(other.tool.previewObjects?.() ?? [])].map((o) => ({ ...o, id: "" }))));
          tool.up(to, pointer(then));
          expect(ctx.ops.length).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it.each(Object.entries(ACTIONS))("%s: names none before the press and after the release", (_name, action) => {
    const { tool } = start(action);
    tool.hover?.(action.from, { shift: false, ctrl: false, alt: false });
    expect(tool.hints?.() ?? []).toEqual([]);
    tool.down(action.from, pointer());
    tool.move([action.to[0]!], pointer());
    tool.up(action.to[0]!, pointer());
    expect(tool.hints?.() ?? []).toEqual([]);
  });

  it("are none for the text and note tools, whose press only places something", () => {
    for (const Writer of [TextTool, NoteTool]) {
      const tool: Tool = new Writer(fakeToolContext());
      tool.down(at(0, 0), pointer());
      expect(tool.hints?.() ?? []).toEqual([]);
    }
  });
});

it("names Shift, which makes the step larger, while the arrow keys move something", () => {
  const ctx = fakeToolContext([box("a", 0, 0)]);
  ctx.selection.add("a");
  const tool = new SelectTool(ctx, false);
  expect(tool.hints()).toEqual([]);
  tool.nudge(1, 0);
  expect(tool.hints()).toEqual([{ keys: ["shift"], does: "steps of 10" }]);
  tool.endNudge();
  expect(tool.hints()).toEqual([]);
});

describe("the keys of a polygon", () => {
  const KEYS: Partial<Record<HintKey, DrawingKey>> = { enter: "enter", escape: "escape", backspace: "backspace", undo: "undo" };
  const CORNERS = [at(0, 0), at(200, 10), at(100, 200)];

  function drafted(corners: Point[]): { ctx: FakeToolContext; tool: ShapeTool } {
    const { ctx, tool } = start({ tool: drawing("shape"), style: { shapeKind: "polygon" }, from: at(0, 0), to: [], names: [] });
    for (const p of corners) {
      tool.down(p, pointer());
      tool.up(p, pointer());
    }
    return { ctx, tool: tool as ShapeTool };
  }
  const state = ({ ctx, tool }: ReturnType<typeof drafted>) => JSON.stringify([ctx.board.objects, tool.previewObjects(), (tool.hints() ?? []).length].map((x) => (Array.isArray(x) ? x.map((o) => ({ ...o, id: "" })) : x)));

  it.each([0, 1, 2, 3])("with %i corners: names the keys that change it, and no other", (n) => {
    const names = drafted(CORNERS.slice(0, n)).tool.hints().flatMap((h) => h.keys);
    for (const [hint, key] of Object.entries(KEYS)) {
      const it = drafted(CORNERS.slice(0, n));
      it.tool.takesKey(key);
      expect(names.includes(hint as HintKey), hint).toBe(state(it) !== state(drafted(CORNERS.slice(0, n))));
    }
    for (const key of ["shift", "ctrl"] as const) {
      // Beside the first corner's line, where Ctrl keeps the next one off it.
      const next = (keys: Parameters<typeof pointer>[0]) => {
        const it = drafted(CORNERS.slice(0, n));
        it.tool.down(at(150, 3), pointer(keys));
        it.tool.up(at(150, 3), pointer(keys));
        it.tool.hover(at(300, 100), { shift: false, ctrl: false, alt: false });
        return state(it);
      };
      expect(names.includes(key), key).toBe(next(MODIFIERS[key]) !== next({}));
    }
  });

  it("names neither Shift nor Ctrl when there can be no further corner", () => {
    const round = Array.from({ length: MAX_CORNERS }, (_, i) => at(1000 * Math.cos((i / MAX_CORNERS) * 2 * Math.PI), 1000 * Math.sin((i / MAX_CORNERS) * 2 * Math.PI)));
    expect(drafted(round).tool.hints().flatMap((h) => h.keys)).toEqual(["enter", "double-click", "backspace", "undo", "escape"]);
  });
});

describe("the keys while cropping", () => {
  it("show always, with those of a drag beside them", () => {
    const { ctx, tool } = start({ objects: [image, target], tool: select, from: at(0, 0), to: [], names: [] });
    ctx.pictureOf = () => ({ width: 100, height: 100 }) as ImageBitmap;
    const crop = tool as SelectTool;
    crop.crop("i");
    expect(crop.hints()).toEqual([{ keys: ["enter", "escape"], does: "finish cropping", always: true }]);
    crop.down(at(104, 104), pointer());
    crop.move([at(150, 140)], pointer());
    expect(crop.hints().flatMap((h) => h.keys)).toEqual(["enter", "escape", "shift", "alt", "ctrl"]);
    crop.up(at(150, 140), pointer());
    crop.endCrop();
    expect(crop.hints()).toEqual([]);
  });
});

describe("Escape during a drag", () => {
  it("comes last, in place of what else Escape does, and always where that shows always", () => {
    const shift = { keys: ["shift"], does: "a" } as const;
    expect(givingUp([shift])).toEqual([shift, { keys: ["escape"], does: "give up" }]);
    expect(givingUp([{ keys: ["enter", "escape"], does: "finish", always: true }, shift])).toEqual([shift, { keys: ["escape"], does: "give up", always: true }]);
  });

  it("is not named for a press that only added to the selection", () => {
    const { tool } = start({ objects: [target], tool: select, from: at(0, 0), to: [], names: [] });
    tool.down(at(300, 350), pointer({ shiftKey: true }));
    expect(tool.givesUp!()).toBe(false);
    tool.up(at(300, 350), pointer());
    tool.down(at(300, 350), pointer());
    expect(tool.givesUp!()).toBe(true);
  });
});

it("says which keys are held", () => {
  const hints = [{ keys: ["shift"], does: "a" }, { keys: ["ctrl"], does: "b" }, { keys: ["enter"], does: "c" }] as const;
  expect(shownHints(hints, { shift: true, ctrl: false }).map((h) => h.held)).toEqual([true, false, false]);
  expect(shownHints(hints, { shift: false, ctrl: true }).map((h) => h.held)).toEqual([false, true, false]);
});
