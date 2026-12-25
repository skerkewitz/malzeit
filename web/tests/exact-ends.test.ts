// Ends of connectors that are drawn at their place inside an object (connectors spec, "Ends at their
// place"; ADR-6J0Y2S6V).
import { describe, expect, it } from "vitest";
import { restyle, styleAfter } from "../src/engine/commands";
import { connectorGeometry } from "../src/engine/connectorPath";
import { connectorTexts } from "../src/engine/connectorText";
import { bindTo, deriveConnectors, outlinesIn } from "../src/engine/connectors";
import { DEFAULT_STYLE } from "../src/engine/style";
import { SelectTool } from "../src/engine/tools/select";
import { ShapeTool } from "../src/engine/tools/shape";
import type { BoardObject, ConnectorObject, FrameObject } from "../src/engine/types";
import { box, drag, fakeToolContext, measure, pointer, segment } from "./fakeToolContext";

const target = box("t", 200, 0, 200, 200) as Extract<BoardObject, { type: "shape" }>;
const frame: FrameObject = { id: "f", type: "frame", x: 200, y: 0, w: 200, h: 200, name: "F" };

/** A connector from (x1, y1) to (x2, y2) in `target`, drawn at that place if `exact`. */
function line(x1: number, y1: number, x2: number, y2: number, exact: boolean, more: Partial<ConnectorObject> = {}): ConnectorObject {
  return { ...(segment("c", x1, y1, x2, y2) as ConnectorObject), endHead: "arrow", end: bindTo(target, x2, y2, measure, exact), ...more };
}
const drawn = (o: ConnectorObject, objects: BoardObject[] = [target]) => connectorGeometry(o, outlinesIn(o, objects, measure));
const lastOf = (points: number[]) => points.slice(-2);

describe("an end at its place", () => {
  it.each(["straight", "elbow", "curve"] as const)("is reached by a %s connector, tip and all, and without it the outline is", (route) => {
    const how = { ...(route !== "straight" && { route }), ...(route === "curve" && { via: [{ t: 0.5, dx: 0, dy: 20 }] }) };
    const exact = drawn(line(0, 80, 260, 100, true, how));
    expect(lastOf(exact.path)).toEqual([260, 100]);
    expect(exact.heads[0].points.slice(2, 4)).toEqual([260, 100]);
    expect(lastOf(drawn(line(0, 80, 260, 100, false, how)).path)[0]).toBeLessThan(200);
  });

  it("works for a start, and for both ends of one connector", () => {
    const other = box("o", -200, 0, 100, 200) as typeof target;
    const o = line(-150, 60, 300, 120, true, { start: bindTo(other, -150, 60, measure, true), startHead: "circle" });
    expect(drawn(o, [target, other]).path).toEqual([-150, 60, 300, 120]);
  });

  it("changes nothing about the way of an elbow outside the object", () => {
    const [exact, edge] = [true, false].map((on) => drawn(line(0, 300, 240, 90, on, { route: "elbow" })).path);
    expect(exact.slice(0, -2)).toEqual(edge.slice(0, -2));
    expect(lastOf(exact)).toEqual([240, 90]);
  });

  it("lets an elbow stay inside the object when its other end is there too", () => {
    const { path } = drawn(line(220, 100, 380, 150, true, { route: "elbow" }));
    for (let i = 0; i < path.length; i += 2) {
      expect(path[i]).toBeGreaterThanOrEqual(200);
      expect(path[i]).toBeLessThanOrEqual(400);
    }
    expect(lastOf(path)).toEqual([380, 150]);
  });

  it("does not exist at a frame, whose ends are on the edge", () => {
    expect(bindTo(frame, 200, 100, measure, true)).toEqual({ id: "f", fx: 0, fy: 0.5 });
    const at = (exact: boolean) => drawn({ ...line(0, 100, 200, 100, false), end: { id: "f", fx: 0, fy: 0.5, ...(exact && { exact: true }) } }, [frame]).path;
    expect(at(true)).toEqual(at(false));
  });

  it("has its text beside it, also inside the object", () => {
    const o = line(0, 100, 350, 100, true, { endText: "here" });
    deriveConnectors([target, o], measure);
    const [{ box: text }] = connectorTexts(o, measure).labels;
    expect(text.x).toBeGreaterThan(250);
  });
});

describe("Ctrl while drawing and dragging", () => {
  const way = [{ x: 0, y: 80 }, { x: 260, y: 100 }];
  const last = (ctx: ReturnType<typeof fakeToolContext>) => ctx.board.objects.at(-1) as ConnectorObject;

  it("draws the end at its place, and not without it", () => {
    const ctx = fakeToolContext([target]);
    drag(new ShapeTool(ctx, "arrow"), way, { ctrlKey: true });
    expect(last(ctx).end).toEqual({ id: "t", fx: 0.3, fy: 0.5, exact: true });
    drag(new ShapeTool(ctx, "arrow"), way);
    expect(last(ctx).end).toEqual({ id: "t", fx: 0.3, fy: 0.5 });
  });

  it("holds with Shift, and just outside the outline", () => {
    const ctx = fakeToolContext([target]);
    drag(new ShapeTool(ctx, "arrow"), [{ x: 0, y: 80 }, { x: 260, y: 84 }], { ctrlKey: true, shiftKey: true });
    expect(last(ctx)).toMatchObject({ y2: 80, end: { exact: true } });
    drag(new ShapeTool(ctx, "arrow"), [{ x: 0, y: 80 }, { x: 196, y: 100 }], { metaKey: true });
    expect(last(ctx)).toMatchObject({ x2: 196, y2: 100, end: { exact: true } });
  });

  it("counts for the start at the press, for the end at the release", () => {
    const ctx = fakeToolContext([target]);
    const tool = new ShapeTool(ctx, "line");
    tool.down({ x: 260, y: 100 }, pointer({ ctrlKey: true }));
    tool.move([{ x: 300, y: 150 }], pointer());
    tool.up({ x: 330, y: 170 }, pointer());
    expect(last(ctx).start).toHaveProperty("exact", true);
    expect(last(ctx).end).not.toHaveProperty("exact");
  });

  it("shows in the preview as soon as the key goes down or up", () => {
    const ctx = fakeToolContext([target]);
    const tool = new ShapeTool(ctx, "arrow");
    tool.down(way[0], pointer());
    tool.move([way[1]], pointer());
    const end = () => (tool.previewObjects()[0] as ConnectorObject).end;
    expect(end()).toEqual({ id: "t", fx: 0.3, fy: 0.5 });
    tool.move([way[1]], pointer({ ctrlKey: true }));
    expect(end()).toHaveProperty("exact", true);
    tool.move([way[1]], pointer());
    expect(end()).not.toHaveProperty("exact");
  });

  it("works for an end moved by its handle, also without a move of the pointer", () => {
    const ctx = fakeToolContext([target, segment("c", 0, 300, 100, 300)]);
    ctx.selection.pick(new Set(["c"]));
    const tool = new SelectTool(ctx, false);
    tool.down({ x: 100, y: 300 }, pointer());
    tool.move([{ x: 260, y: 60 }], pointer());
    expect(last(ctx).end).toEqual({ id: "t", fx: 0.3, fy: 0.3 });
    tool.move([{ x: 260, y: 60 }], pointer({ ctrlKey: true }));
    expect(last(ctx).end).toHaveProperty("exact", true);
    tool.up({ x: 260, y: 60 }, pointer({ ctrlKey: true }));
    expect(last(ctx)).toMatchObject({ x2: 260, y2: 60, end: { exact: true } });
    // Moved again without the key, it stops at the outline again.
    drag(tool, [{ x: 260, y: 60 }, { x: 280, y: 70 }]);
    expect(last(ctx).end).toEqual({ id: "t", fx: 0.4, fy: 0.35 });
  });
});

describe("switching a stuck end", () => {
  const free = segment("free", 0, 0, 9, 9);

  it("changes only connectors that stick there, and back to what they were", () => {
    const edge = line(0, 80, 260, 100, false);
    const op = restyle([target, edge, free], new Set(["t", "c", "free"]), { endExact: true }, measure);
    expect(op).toMatchObject({ kind: "update", items: [{ after: { id: "c", end: { ...edge.end, exact: true } } }] });
    const after = op!.kind === "update" ? op!.items[0].after : null;
    expect(restyle([after!], new Set(["c"]), { endExact: false }, measure)).toMatchObject({ items: [{ after: edge }] });
    expect(restyle([edge], new Set(["c"]), { startExact: true }, measure)).toBeNull();
  });

  it("is no style of new connectors", () => {
    expect(styleAfter(DEFAULT_STYLE, { endExact: true }, new Set(["connector"]))).toBe(DEFAULT_STYLE);
  });
});
