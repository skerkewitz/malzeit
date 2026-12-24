// The Select and Lasso tools without a browser: picking, moving, resizing, the ends of a line,
// and what a double-click opens (selection, move-and-resize and connectors specs).
import { describe, expect, it } from "vitest";
import { connectorGeometry, controlPoints } from "../src/engine/connectorPath";
import { selectionFrame } from "../src/engine/tools/handles";
import { LOCKED } from "../src/engine/tools/pointers";
import { SelectTool } from "../src/engine/tools/select";
import type { Point } from "../src/engine/tools/tool";
import type { BoardObject, ConnectorObject } from "../src/engine/types";
import { box, countingContext, drag, fakeToolContext, measure, pointer, segment, type FakeToolContext } from "./fakeToolContext";

const note: BoardObject = { id: "n", type: "note", x: 400, y: 0, w: 100, h: 100, text: "hi", color: "#ffec99" };
const text: BoardObject = { id: "t", type: "text", x: 400, y: 300, text: "hello", size: 20, color: "#000" };
/** A line from (300, 50) whose end sticks to the middle of the right side of box("a", 0, 0). */
const stuckLine: BoardObject = { ...(segment("l", 300, 50, 100, 50) as ConnectorObject), end: { id: "a", fx: 1, fy: 0.5 } };
const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 300, w: 100, h: 100, source: "graph TD; A-->B" };

/** The corner handles of the selection's frame, clockwise from the top left. */
function handles(ctx: FakeToolContext): Point[] {
  const f = selectionFrame(ctx.board.objects, ctx.selection, measure, ctx.view().zoom)!;
  return [
    { x: f.x, y: f.y },
    { x: f.x + f.w, y: f.y },
    { x: f.x + f.w, y: f.y + f.h },
    { x: f.x, y: f.y + f.h },
  ];
}

function selected(ctx: FakeToolContext): string[] {
  return [...ctx.selection].sort();
}

describe("SelectTool: picking", () => {
  it("selects the object clicked, and nothing after a click on empty space", () => {
    const ctx = fakeToolContext([box("a", 0, 0), box("b", 200, 0)]);
    const tool = new SelectTool(ctx, false);
    drag(tool, [{ x: 0, y: 50 }]);
    expect(selected(ctx)).toEqual(["a"]);
    drag(tool, [{ x: 200, y: 50 }]);
    expect(selected(ctx)).toEqual(["b"]);
    drag(tool, [{ x: 150, y: 500 }]);
    expect(selected(ctx)).toEqual([]);
    expect(ctx.ops).toEqual([]);
    expect(ctx.calls.selection).toBeGreaterThanOrEqual(3);
  });

  it("adds and takes away with Shift", () => {
    const ctx = fakeToolContext([box("a", 0, 0), box("b", 200, 0)]);
    const tool = new SelectTool(ctx, false);
    drag(tool, [{ x: 0, y: 50 }]);
    drag(tool, [{ x: 200, y: 50 }], { shiftKey: true });
    expect(selected(ctx)).toEqual(["a", "b"]);
    drag(tool, [{ x: 0, y: 50 }], { shiftKey: true });
    expect(selected(ctx)).toEqual(["b"]);
  });

  it("makes a clicked object of several selected the only one", () => {
    const ctx = fakeToolContext([box("a", 0, 0), box("b", 200, 0)]);
    ctx.selection.add("a").add("b");
    drag(new SelectTool(ctx, false), [{ x: 0, y: 50 }]);
    expect(selected(ctx)).toEqual(["a"]);
  });

  it("selects what lies wholly inside a dragged box, adding with Shift", () => {
    const ctx = fakeToolContext([box("a", 0, 0, 50, 50), box("b", 100, 0, 50, 50), box("c", 500, 500, 50, 50)]);
    const tool = new SelectTool(ctx, false);
    tool.down({ x: -10, y: -10 }, pointer());
    tool.move([{ x: 120, y: 60 }], pointer());
    expect(tool.busy()).toBe(true);
    const { ctx: canvas, calls } = countingContext();
    tool.preview(canvas);
    expect(calls).toContain("strokeRect");
    tool.up({ x: 160, y: 60 }, pointer());
    expect(selected(ctx)).toEqual(["a", "b"]);
    drag(tool, [{ x: 490, y: 490 }, { x: 560, y: 560 }], { shiftKey: true });
    expect(selected(ctx)).toEqual(["a", "b", "c"]);
  });

  it("draws a loop with Alt, and with the Lasso tool always", () => {
    const objects = [box("a", 0, 0, 50, 50), box("b", 100, 0, 50, 50)];
    const loop = [
      { x: -10, y: -10 },
      { x: 70, y: -10 },
      { x: 70, y: 70 },
      { x: -10, y: 70 },
      { x: -10, y: -10 },
    ];
    const alt = fakeToolContext(objects);
    const select = new SelectTool(alt, false);
    select.altChanged(true);
    expect(select.cursor).toBe("crosshair");
    select.down(loop[0]!, pointer({ altKey: true }));
    for (const p of loop.slice(1)) select.move([p], pointer());
    const { ctx: canvas, calls } = countingContext();
    select.preview(canvas);
    expect(calls).toContain("lineTo");
    select.up(loop[4]!, pointer());
    expect(selected(alt)).toEqual(["a"]);

    const lasso = fakeToolContext(objects);
    drag(new SelectTool(lasso, true), loop);
    expect(selected(lasso)).toEqual(["a"]);
  });

  it("picks a group that frames hide in part, and nothing of one they hide wholly", () => {
    const frame = { id: "f", type: "frame", x: 0, y: 0, w: 200, h: 200, name: "" } as BoardObject;
    // A key that puts an object behind the frames.
    const under = "A" + "0".repeat(25) + "1";
    const pair = (group: string, x: number): BoardObject[] => [20, x].map((at, i) => ({ ...box(`${group}${i + 1}`, at, 20, 30, 30), groups: [group], order: under }));
    const ctx = fakeToolContext([...pair("p", 300), ...pair("q", 100), frame]);
    const loop = [{ x: 10, y: 10 }, { x: 400, y: 10 }, { x: 400, y: 100 }, { x: 10, y: 100 }];
    drag(new SelectTool(ctx, true), loop);
    expect(selected(ctx)).toEqual(["p1", "p2"]);
    expect(ctx.opened).toEqual(["used null"]);
    // A loop that picks nothing keeps the Lasso.
    const none = fakeToolContext([...pair("q", 100), frame]);
    drag(new SelectTool(none, true), loop);
    expect([selected(none), none.opened]).toEqual([[], []]);
  });

  it("starts a loop with the Lasso tool also on an object that is not selected", () => {
    const ctx = fakeToolContext([box("a", 0, 0, 50, 50)]);
    const lasso = new SelectTool(ctx, true);
    lasso.hover({ x: 0, y: 25 });
    expect(lasso.cursor).toBe("crosshair");
    drag(lasso, [{ x: 0, y: 25 }, { x: 10, y: 25 }]);
    expect(ctx.board.objects[0]).toMatchObject({ x: 0, y: 0 });
  });

  it("leaves out what is being written", () => {
    const ctx = fakeToolContext([box("a", 0, 0, 50, 50)]);
    ctx.editing.add("a");
    const tool = new SelectTool(ctx, false);
    drag(tool, [{ x: 0, y: 25 }]);
    drag(tool, [{ x: -10, y: -10 }, { x: 60, y: 60 }]);
    expect(selected(ctx)).toEqual([]);
  });
});

describe("SelectTool: moving and resizing", () => {
  it("moves the selection on screen during the drag and records one step at the end", () => {
    const ctx = fakeToolContext([box("a", 0, 0), box("b", 200, 0)]);
    ctx.selection.add("a").add("b");
    const tool = new SelectTool(ctx, false);
    tool.hover({ x: 0, y: 50 });
    expect(tool.cursor).toBe("move");
    tool.down({ x: 0, y: 50 }, pointer());
    // Closer than a click distance: still a click.
    tool.move([{ x: 1, y: 50 }], pointer());
    expect(ctx.at("a")).toMatchObject({ x: 0 });
    tool.move([{ x: 30, y: 70 }], pointer());
    expect(ctx.at("a")).toMatchObject({ x: 30, y: 20 });
    expect(ctx.ops).toEqual([]);
    tool.up({ x: 40, y: 70 }, pointer());
    expect(ctx.at("a")).toMatchObject({ x: 40, y: 20 });
    expect(ctx.at("b")).toMatchObject({ x: 240, y: 20 });
    expect(ctx.ops.map((o) => [o.how, o.op.kind])).toEqual([["record", "update"]]);
    ctx.board.undo();
    expect(ctx.at("a")).toMatchObject({ x: 0, y: 0 });
  });

  it("puts everything back when the drag is lost", () => {
    // The line's end sticks to the right side of "a".
    const ctx = fakeToolContext([box("a", 0, 0), stuckLine]);
    const tool = new SelectTool(ctx, false);
    tool.down({ x: 0, y: 50 }, pointer());
    tool.move([{ x: 0, y: 150 }], pointer());
    expect(ctx.at("l")).toMatchObject({ x2: 100, y2: 150 });
    tool.cancel();
    expect(ctx.at("a")).toMatchObject({ x: 0, y: 0 });
    expect(ctx.at("l")).toMatchObject({ x2: 100, y2: 50 });
    expect(ctx.ops).toEqual([]);
  });

  it("moves the stuck ends of other lines along, in the same step", () => {
    const ctx = fakeToolContext([box("a", 0, 0), stuckLine]);
    drag(new SelectTool(ctx, false), [
      { x: 0, y: 50 },
      { x: 0, y: 150 },
    ]);
    expect(ctx.at("l")).toMatchObject({ x1: 300, y1: 50, x2: 100, y2: 150 });
    const op = ctx.ops[0]!.op;
    expect(op.kind === "update" && op.items.map((c) => c.after.id).sort()).toEqual(["a", "l"]);
  });

  it("unsticks a line moved with another object from what does not move with it (connectors spec, 'Move the arrow with another object')", () => {
    const ctx = fakeToolContext([box("a", 0, 0), stuckLine, note]);
    ctx.selection.add("l").add("n");
    drag(new SelectTool(ctx, false), [
      { x: 250, y: 50 },
      { x: 250, y: 250 },
    ]);
    expect(ctx.at("l")).toMatchObject({ y1: 250, y2: 250 });
    expect(ctx.at("l")).not.toHaveProperty("end");
  });

  it("reshapes a single selected line with a stuck end instead of moving it, as one step (move-and-resize spec, 'Reshape a stuck connector by dragging it')", () => {
    const ctx = fakeToolContext([box("a", 0, 0), stuckLine]);
    ctx.selection.add("l");
    drag(new SelectTool(ctx, false), [
      { x: 250, y: 50 },
      { x: 250, y: 110 },
    ]);
    const l = ctx.at("l") as ConnectorObject;
    expect(l).toMatchObject({ x1: 300, y1: 50, x2: 100, y2: 50, end: { id: "a" } });
    expect(controlPoints(l)).toEqual([{ x: 250, y: 110 }]);
    expect(ctx.ops.map((o) => o.op.kind)).toEqual(["update"]);
  });

  it("only selects a stuck line with the first press, and slides its text at once", () => {
    const ctx = fakeToolContext([box("a", 0, 0), stuckLine]);
    drag(new SelectTool(ctx, false), [
      { x: 250, y: 50 },
      { x: 250, y: 10 },
    ]);
    expect([...ctx.selection]).toEqual(["l"]);
    expect(ctx.ops).toEqual([]);
    const texted = fakeToolContext([box("a", 0, 0), { ...stuckLine, text: "reads" } as BoardObject]);
    drag(new SelectTool(texted, false), [
      { x: 200, y: 50 },
      { x: 240, y: 50 },
    ]);
    expect(texted.ops.map((o) => o.op.kind)).toEqual(["update"]);
    expect(controlPoints(texted.at("l") as ConnectorObject)).toEqual([]);
  });

  it("moves a free line as a whole (connectors spec, 'Drag a free arrow')", () => {
    const ctx = fakeToolContext([segment("l", 300, 50, 100, 50)]);
    ctx.selection.add("l");
    drag(new SelectTool(ctx, false), [
      { x: 250, y: 50 },
      { x: 350, y: 50 },
    ]);
    expect(ctx.at("l")).toMatchObject({ x1: 400, x2: 200 });
    expect(ctx.at("l")).not.toHaveProperty("via");
  });

  it("slides the segment of a stuck elbow its body is dragged by, and adds segments at one with a single turn", () => {
    const elbow: BoardObject = { ...(segment("l", 100, 50, 200, 400) as ConnectorObject), route: "elbow", start: { id: "a", fx: 1, fy: 0.5 } };
    const ctx = fakeToolContext([box("a", 0, 0), elbow]);
    ctx.selection.add("l");
    // The elbow leaves the box to the right and turns down at x = 200 only: one turn.
    drag(new SelectTool(ctx, false), [
      { x: 150, y: 50 },
      { x: 150, y: 90 },
    ]);
    // Its first segment, moved 40 down: out of the box, down, across, and down to the end.
    expect(connectorGeometry(ctx.at("l") as ConnectorObject, { start: [0, 0, 100, 0, 100, 100, 0, 100], end: null }).line).toEqual([100, 50, 124, 50, 124, 90, 200, 90, 200, 400]);
    // A slip that ends where the segment was changes nothing.
    const still = fakeToolContext([box("a", 0, 0), elbow]);
    still.selection.add("l");
    drag(new SelectTool(still, false), [
      { x: 150, y: 50 },
      { x: 150, y: 54 },
    ]);
    expect(still.at("l")).toEqual(elbow);
    expect(still.ops).toEqual([]);
    const twoTurns: BoardObject = { ...elbow, end: { id: "b", fx: 0, fy: 0.5 }, x2: 400, y2: 250 };
    const ctx2 = fakeToolContext([box("a", 0, 0), box("b", 400, 200), twoTurns]);
    ctx2.selection.add("l");
    // Its middle segment runs down at x = 250 (halfway between the stubs at 124 and 376).
    drag(new SelectTool(ctx2, false), [
      { x: 250, y: 150 },
      { x: 290, y: 150 },
    ]);
    expect(ctx2.at("l")).toMatchObject({ bend: 40, start: { id: "a" }, end: { id: "b" } });
  });

  it("adds a point by dragging a segment handle, moves it by its handle and removes it by a double-click (move-and-resize spec, 'Shape a connector with control points')", () => {
    const ctx = fakeToolContext([segment("l", 0, 0, 200, 0)]);
    ctx.selection.add("l");
    const tool = new SelectTool(ctx, false);
    // A click on the segment handle changes nothing.
    drag(tool, [{ x: 100, y: 0 }]);
    expect(ctx.ops).toEqual([]);
    drag(tool, [
      { x: 100, y: 0 },
      { x: 100, y: 80 },
    ]);
    expect(controlPoints(ctx.at("l") as ConnectorObject)).toEqual([{ x: 100, y: 80 }]);
    drag(tool, [
      { x: 100, y: 80 },
      { x: 100, y: 120 },
    ]);
    expect(controlPoints(ctx.at("l") as ConnectorObject)).toEqual([{ x: 100, y: 120 }]);
    tool.doubleClick({ x: 100, y: 120 });
    expect(ctx.at("l")).not.toHaveProperty("via");
    expect(ctx.ops.map((o) => o.op.kind)).toEqual(["update", "update", "update"]);
  });
  it("resizes from a corner handle about the opposite corner", () => {
    const ctx = fakeToolContext([box("a", 0, 0)]);
    ctx.selection.add("a");
    const tool = new SelectTool(ctx, false);
    const corner = handles(ctx)[2]!;
    tool.hover(corner);
    expect(tool.cursor).toBe("nwse-resize");
    tool.hover(handles(ctx)[1]!);
    expect(tool.cursor).toBe("nesw-resize");
    drag(tool, [corner, { x: corner.x + 100, y: corner.y + 50 }]);
    expect(ctx.at("a")).toMatchObject({ x: 0, y: 0, w: 200, h: 150 });
    expect(ctx.ops.map((o) => o.op.kind)).toEqual(["update"]);
  });

  it("keeps the proportions with Shift, and for texts always", () => {
    const ctx = fakeToolContext([box("a", 0, 0)]);
    ctx.selection.add("a");
    const tool = new SelectTool(ctx, false);
    const corner = handles(ctx)[2]!;
    tool.down(corner, pointer());
    tool.move([{ x: corner.x + 100, y: corner.y }], pointer());
    expect(ctx.at("a")).toMatchObject({ w: 200, h: 100 });
    tool.move([{ x: corner.x + 100, y: corner.y }], pointer({ shiftKey: true }));
    expect(ctx.at("a")).toMatchObject({ w: 200, h: 200 });
    tool.up({ x: corner.x + 100, y: corner.y }, pointer({ shiftKey: true }));

    const words = fakeToolContext([text]);
    words.selection.add("t");
    const before = words.at("t") as { size: number };
    const c = handles(words)[2]!;
    drag(new SelectTool(words, false), [c, { x: c.x + 200, y: c.y }]);
    expect((words.at("t") as { size: number }).size).toBeGreaterThan(before.size);
  });

  it("keeps a resized selection at least a few screen pixels big", () => {
    const ctx = fakeToolContext([box("a", 0, 0)]);
    ctx.selection.add("a");
    const corner = handles(ctx)[2]!;
    drag(new SelectTool(ctx, false), [corner, { x: -500, y: -500 }]);
    const a = ctx.at("a") as { w: number; h: number };
    expect(a.w).toBeGreaterThan(0);
    expect(a.h).toBeGreaterThan(0);
  });

  it("moves an end of the only selected line and sticks it to what it is dropped on", () => {
    const ctx = fakeToolContext([box("a", 300, 0), segment("l", 0, 50, 100, 50)]);
    ctx.selection.add("l");
    const tool = new SelectTool(ctx, false);
    tool.hover({ x: 100, y: 50 });
    expect(tool.cursor).toBe("crosshair");
    tool.down({ x: 100, y: 50 }, pointer());
    tool.move([{ x: 300, y: 50 }], pointer());
    const { ctx: canvas, calls } = countingContext();
    tool.preview(canvas);
    expect(calls).toContain("stroke");
    tool.up({ x: 300, y: 50 }, pointer());
    expect(ctx.at("l")).toMatchObject({ x1: 0, y1: 50, x2: 300, y2: 50, end: { id: "a", fx: 0, fy: 0.5 } });
    expect(ctx.ops.map((o) => o.op.kind)).toEqual(["update"]);
  });

  it("moves an end at a step of 45 degrees with Shift, and puts it back on cancel", () => {
    const ctx = fakeToolContext([segment("l", 0, 0, 100, 0)]);
    ctx.selection.add("l");
    const tool = new SelectTool(ctx, false);
    tool.down({ x: 0, y: 0 }, pointer());
    tool.move([{ x: 10, y: 20 }], pointer());
    expect(ctx.at("l")).toMatchObject({ x1: 10, y1: 20 });
    tool.move([{ x: 10, y: 20 }], pointer({ shiftKey: true }));
    const l = ctx.at("l") as { x1: number; y1: number };
    expect(Math.abs(l.y1) < 1e-9 || Math.abs(Math.abs(l.y1) - Math.abs(l.x1 - 100)) < 1e-9).toBe(true);
    tool.cancel();
    expect(ctx.at("l")).toMatchObject({ x1: 0, y1: 0, x2: 100, y2: 0 });
  });
});

describe("SelectTool: double-click", () => {
  it("opens a note for writing, and a press finishes it and does what it does elsewhere", () => {
    const ctx = fakeToolContext([note, box("s", 0, 200)]);
    ctx.selection.add("n");
    const tool = new SelectTool(ctx, false);
    tool.doubleClick({ x: 450, y: 50 });
    expect(ctx.opened).toEqual(["note n"]);
    expect(selected(ctx)).toEqual([]);
    ctx.editing.add("n");
    tool.viewChanged();
    drag(tool, [{ x: 0, y: 0 }]);
    expect(ctx.opened).toEqual(["note n", "finished"]);
    expect(selected(ctx)).toEqual([]);
    ctx.editing.clear();
    tool.doubleClick({ x: 450, y: 50 });
    ctx.editing.add("n");
    tool.hover({ x: 0, y: 250 });
    expect(tool.cursor).toBe("move");
    drag(tool, [{ x: 0, y: 250 }]);
    expect(ctx.opened.slice(2)).toEqual(["note n", "finished"]);
    expect(selected(ctx)).toEqual(["s"]);
  });

  it("opens the note that is meant, also when another one lies on its middle", () => {
    const ctx = fakeToolContext([note, { ...note, id: "high", x: 420 } as BoardObject]);
    const tool = new SelectTool(ctx, false);
    tool.doubleClick({ x: 410, y: 50 });
    tool.writeText("n");
    expect(ctx.opened.filter((o) => o !== "finished")).toEqual(["note n", "note n"]);
  });

  it("forgets a field that closed by itself", () => {
    const ctx = fakeToolContext([note]);
    const tool = new SelectTool(ctx, false);
    tool.doubleClick({ x: 450, y: 50 });
    // Escape closed the field: nothing is being written any more.
    drag(tool, [{ x: 450, y: 0 }]);
    expect(selected(ctx)).toEqual(["n"]);
    expect(ctx.opened).toEqual(["note n"]);
  });

  it("opens a text, the editor of a diagram, and the text of a shape", () => {
    const ctx = fakeToolContext([text, diagram, box("s", 0, 0)]);
    const tool = new SelectTool(ctx, false);
    tool.doubleClick({ x: 410, y: 310 });
    expect(ctx.opened[0]).toBe("text t");
    tool.doubleClick({ x: 50, y: 350 });
    expect(ctx.opened[1]).toBe("diagram m");
    expect(selected(ctx)).toEqual(["m"]);
    // Inside a shape without fill, away from its outline.
    tool.doubleClick({ x: 50, y: 50 });
    expect(ctx.opened.slice(2)).toEqual(["finished", "shape text s"]);
    expect(selected(ctx)).toEqual([]);
  });

  it("opens the text of a connector: the one there, that of an end close by, else the one on the line", () => {
    const line = { ...segment("l", 0, 0, 400, 0), endText: "many" } as BoardObject;
    const ctx = fakeToolContext([line]);
    const tool = new SelectTool(ctx, false);
    for (const [x, y] of [[200, 0], [20, 0], [380, 0], [380, -15]] as const) {
      tool.doubleClick({ x, y });
      tool.finish();
    }
    expect(ctx.opened.filter((o) => o !== "finished")).toEqual(["text of l", "startText of l", "endText of l", "endText of l"]);
  });

  it("opens the object under a line, but the line's text over it", () => {
    const line = { ...segment("l", 300, 350, 700, 350), text: "reads" } as BoardObject;
    const note: BoardObject = { id: "n", type: "note", x: 400, y: 250, w: 200, h: 200, text: "", color: "#ffec99" };
    const ctx = fakeToolContext([note, line]);
    const tool = new SelectTool(ctx, false);
    tool.doubleClick({ x: 430, y: 350 });
    tool.doubleClick({ x: 500, y: 350 });
    expect(ctx.opened.filter((o) => o !== "finished")).toEqual(["note n", "text of l"]);
  });

  it("opens a line inside a shape without fill, and the shape beside the line", () => {
    const ctx = fakeToolContext([{ ...box("s", 0, 0), w: 400, h: 400 } as BoardObject, segment("l", 50, 200, 350, 200)]);
    const tool = new SelectTool(ctx, false);
    tool.doubleClick({ x: 200, y: 200 });
    tool.doubleClick({ x: 200, y: 300 });
    expect(ctx.opened.filter((o) => o !== "finished")).toEqual(["text of l", "shape text s"]);
  });

  it("opens nothing on empty space", () => {
    const ctx = fakeToolContext([segment("l", 0, 0, 100, 0)]);
    const tool = new SelectTool(ctx, false);
    tool.doubleClick({ x: 500, y: 500 });
    tool.finish();
    expect(ctx.opened).toEqual([]);
  });
});

describe("SelectTool: links in notes (formatted-text spec, \"Opening a link\")", () => {
  // One line of text, centred in the note: the link starts at the padding.
  const source = "[plan](https://example.com/plan) later";
  const linked: BoardObject = { id: "k", type: "note", x: 0, y: 0, w: 300, h: 100, text: source, color: "#ffec99", markdown: true };
  const onLink = { x: 20, y: 50 };

  it("opens a link on Ctrl+click or Cmd+click and leaves the selection alone", () => {
    const ctx = fakeToolContext([linked]);
    const tool = new SelectTool(ctx, false);
    drag(tool, [onLink], { ctrlKey: true });
    drag(tool, [onLink], { metaKey: true });
    expect(ctx.opened).toEqual(["link https://example.com/plan", "link https://example.com/plan"]);
    expect(selected(ctx)).toEqual([]);
    expect(ctx.ops).toEqual([]);
  });

  it("selects on a plain click on a link and opens nothing", () => {
    const ctx = fakeToolContext([linked]);
    drag(new SelectTool(ctx, false), [onLink]);
    expect(selected(ctx)).toEqual(["k"]);
    expect(ctx.opened).toEqual([]);
  });

  it("opens a link in a shape without fill, where a plain click picks nothing, and in a text", () => {
    const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 300, h: 100, color: "#1e1e1e", width: 3, text: source, markdown: true, textAlign: "left" };
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 200, text: source, size: 24, color: "#1e1e1e", markdown: true };
    const ctx = fakeToolContext([rect, text]);
    const tool = new SelectTool(ctx, false);
    drag(tool, [onLink], { ctrlKey: true });
    drag(tool, [{ x: 5, y: 215 }], { ctrlKey: true });
    expect(ctx.opened).toEqual(["link https://example.com/plan", "link https://example.com/plan"]);
    drag(tool, [onLink]);
    expect(selected(ctx)).toEqual([]);
  });

  it("opens nothing on a Ctrl+drag from a link, nor on Ctrl+click beside it, nor in a plain note", () => {
    const plain: BoardObject = { id: "p", type: "note", x: 0, y: 200, w: 300, h: 100, text: source, color: "#ffec99" };
    const ctx = fakeToolContext([linked, plain]);
    const tool = new SelectTool(ctx, false);
    drag(tool, [onLink, { x: 80, y: 50 }], { ctrlKey: true });
    drag(tool, [{ x: 250, y: 50 }], { ctrlKey: true });
    drag(tool, [{ x: 20, y: 250 }], { ctrlKey: true });
    expect(ctx.opened).toEqual([]);
  });

  it("shows a hand over a link while Ctrl is held", () => {
    const ctx = fakeToolContext([linked]);
    const tool = new SelectTool(ctx, false);
    tool.hover(onLink);
    expect(tool.cursor).toBe("move");
    tool.hover(onLink, { shift: false, ctrl: true });
    expect(tool.cursor).toBe("pointer");
    tool.hover({ x: 250, y: 50 });
    expect(tool.cursor).toBe("move");
  });
});

describe("SelectTool: boxes in notes (formatted-text spec, \"Ticking a box\")", () => {
  // Two lines in the largest size, 32, centred in the note: each 40 high or less, boxes at the padding.
  const list: BoardObject = { id: "k", type: "note", x: 0, y: 0, w: 300, h: 200, text: "- [ ] a\n- [x] b", color: "#ffec99", markdown: true };
  const first = { x: 30, y: 82 };
  const second = { x: 30, y: 118 };
  const text = (ctx: ReturnType<typeof fakeToolContext>) => (ctx.at("k") as { text: string }).text;

  it("ticks and unticks on Ctrl+click or Cmd+click and leaves the selection alone", () => {
    const ctx = fakeToolContext([list]);
    const tool = new SelectTool(ctx, false);
    drag(tool, [first], { ctrlKey: true });
    drag(tool, [second], { metaKey: true });
    expect(text(ctx)).toBe("- [x] a\n- [ ] b");
    expect(selected(ctx)).toEqual([]);
    // The browser reports two quick clicks as a double-click too: the note does not open.
    tool.doubleClick(second);
    expect(ctx.opened).toEqual(["tick k 0", "tick k 1"]);
  });

  it("does what it does elsewhere on a plain click, Shift+click, a drag and a double-click", () => {
    const ctx = fakeToolContext([list]);
    const tool = new SelectTool(ctx, false);
    drag(tool, [first]);
    expect(selected(ctx)).toEqual(["k"]);
    drag(tool, [first], { shiftKey: true });
    expect(selected(ctx)).toEqual([]);
    drag(tool, [first, { x: 90, y: 82 }], { ctrlKey: true });
    expect(text(ctx)).toBe("- [ ] a\n- [x] b");
    tool.doubleClick(first);
    expect(ctx.opened).toEqual(["note k"]);
  });

  // One line in the middle of the shape, and one at the top left corner of the text.
  const shape: BoardObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 300, w: 300, h: 200, color: "#1e1e1e", width: 3, text: "- [ ] a", markdown: true, textAlign: "left" };
  const words: BoardObject = { id: "t", type: "text", x: 0, y: 600, text: "- [ ] a", size: 20, color: "#1e1e1e", markdown: true };
  /** Ctrl+clicks along the start of the line at `y`, a box's width and more. */
  const along = (ctx: ReturnType<typeof fakeToolContext>, y: number) => {
    const tool = new SelectTool(ctx, false);
    for (let x = 5; x < 60 && !ctx.opened.length; x += 5) drag(tool, [{ x, y }], { ctrlKey: true });
    return ctx;
  };

  it("ticks in a shape without fill and in a text, where they show Markdown and are not locked", () => {
    expect(along(fakeToolContext([shape]), 400).at("s")).toMatchObject({ text: "- [x] a" });
    expect(along(fakeToolContext([words]), 613).at("t")).toMatchObject({ text: "- [x] a" });
    for (const [o, y] of [[shape, 400], [words, 613]] as const) {
      expect(along(fakeToolContext([{ ...o, locked: true } as BoardObject]), y).opened).toEqual([]);
      const { markdown: _, ...plain } = o as BoardObject & { markdown?: true };
      expect(along(fakeToolContext([plain as BoardObject]), y).opened).toEqual([]);
    }
  });

  it("ticks only in the topmost object: what covers a box hides it, a shape without fill does not", () => {
    const cover: BoardObject = { id: "c", type: "shape", shape: "rect", x: -20, y: 280, w: 400, h: 240, color: "#1e1e1e", width: 3 };
    expect(along(fakeToolContext([shape, cover]), 400).opened).toEqual(["tick s 0"]);
    expect(along(fakeToolContext([shape, { ...cover, fill: "#ffffff" } as BoardObject]), 400).opened).toEqual([]);
  });

  it("does not tick in a locked note, nor beside the box", () => {
    const locked: BoardObject = { ...list, locked: true } as BoardObject;
    const ctx = fakeToolContext([locked]);
    const tool = new SelectTool(ctx, false);
    tool.hover(first, { shift: false, ctrl: true });
    expect(tool.cursor).toBe(LOCKED);
    drag(tool, [first], { ctrlKey: true });
    const free = fakeToolContext([list]);
    drag(new SelectTool(free, false), [{ x: 70, y: 82 }], { ctrlKey: true });
    expect([...ctx.opened, ...free.opened]).toEqual([]);
  });

  it("shows a hand over a box while Ctrl is held", () => {
    const tool = new SelectTool(fakeToolContext([list]), false);
    tool.hover(first);
    expect(tool.cursor).toBe("move");
    tool.hover(first, { shift: false, ctrl: true });
    expect(tool.cursor).toBe("pointer");
    tool.hover({ x: 200, y: 82 });
    expect(tool.cursor).toBe("move");
  });
});

describe("SelectTool: the text on a connector (connector-text spec, \"Slide the text along the line\")", () => {
  const line = { ...segment("l", 0, 0, 400, 0), text: "reads" } as BoardObject;

  it("slides along the line with one change, and leaves the line where it is", () => {
    const ctx = fakeToolContext([line]);
    drag(new SelectTool(ctx, false), [{ x: 200, y: 0 }, { x: 260, y: 30 }, { x: 300, y: 40 }]);
    expect(ctx.at("l")).toEqual({ ...line, textAt: 0.75 });
    expect(ctx.ops).toHaveLength(1);
  });

  it("goes to the middle near it, but not with Ctrl", () => {
    const off = { ...line, textAt: 0.75 } as BoardObject;
    const ctx = fakeToolContext([off]);
    drag(new SelectTool(ctx, false), [{ x: 300, y: 0 }, { x: 203, y: 0 }]);
    expect(ctx.at("l")).toEqual(line);
    const free = fakeToolContext([off]);
    drag(new SelectTool(free, false), [{ x: 300, y: 0 }, { x: 203, y: 0 }], { ctrlKey: true });
    expect(free.at("l")).toEqual({ ...line, textAt: expect.closeTo(203 / 400, 5) });
  });
});
