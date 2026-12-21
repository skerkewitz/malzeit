// Line, arrow and the shape tool: drag from one point to another (shape-tools spec). The shape
// tool draws the kind, fill and outline of the style.
import { bindTo, STICK_REACH, targetAt, type Target } from "../connectors";
import { constrainBox, constrainLine, normaliseBox } from "../geometry";
import { reconnected } from "../style";
import { newId } from "../ids";
import { drawObject } from "../render";
import { drawGuides, guidesOf, SNAP_REACH, snapCorner, type SnapTargets } from "../snap";
import type { Style } from "../style";
import type { ConnectorObject, ShapeObject } from "../types";
import { drawHighlight } from "./handles";
import { placesFreely, type Point, type Tool, type ToolContext } from "./tool";

export type DragKind = "line" | "arrow" | "shape";

/** Drags shorter than this many screen pixels add no shape. */
export const MIN_DRAG_PIXELS = 3;

/** The object an end of a line at (x, y) would stick to (connectors spec). */
export function stickTarget(ctx: ToolContext, x: number, y: number): Target | null {
  return targetAt(ctx.board.objects, x, y, STICK_REACH / ctx.view().zoom, ctx.measure, ctx.editing);
}

/** `line` with its ends stuck to `start` and `end` where they are given. */
export function stuck(ctx: ToolContext, line: ConnectorObject, start: Target | null, end: Target | null): ConnectorObject {
  const out = { ...line };
  if (start) out.start = bindTo(start, line.x1, line.y1, ctx.measure);
  if (end) out.end = bindTo(end, line.x2, line.y2, ctx.measure);
  return out;
}

export class ShapeTool implements Tool {
  readonly cursor = "crosshair";
  /** `start` is snapped, `pressed` is where the pointer went down; `freely`: Ctrl is held, so the
   * end does not snap. */
  private drag: {
    id: string;
    pressed: Point;
    start: Point;
    end: Point;
    shift: boolean;
    freely: boolean;
    targets: SnapTargets;
    style: Style;
    startTarget: Target | null;
  } | null = null;

  constructor(
    private readonly ctx: ToolContext,
    readonly kind: DragKind,
  ) {}

  down(p: Point, e: PointerEvent): void {
    const startTarget = this.targetAt(p.x, p.y);
    const targets = this.ctx.snapTargets(new Set());
    // A line's ends stick to objects instead of lining up with them (connectors spec).
    if (this.kind !== "shape") targets.boxes = [];
    const freely = placesFreely(e);
    const start = startTarget || freely ? p : this.snapped(p, targets);
    this.drag = { id: newId(), pressed: p, start, end: p, shift: e.shiftKey, freely, targets, style: this.ctx.style(), startTarget };
    this.ctx.previewChanged();
  }

  move(points: Point[], e: PointerEvent): void {
    if (!this.drag) return;
    this.drag.end = points[points.length - 1];
    this.drag.shift = e.shiftKey;
    this.drag.freely = placesFreely(e);
    this.ctx.previewChanged();
  }

  up(p: Point, e: PointerEvent): void {
    if (!this.drag) return;
    this.drag.end = p;
    this.drag.shift = e.shiftKey;
    this.drag.freely = placesFreely(e);
    let shape = this.shape();
    const { pressed, end, startTarget } = this.drag;
    this.drag = null;
    if (shape && shape.type === "connector") {
      // The ends stick to what they were drawn on (connectors spec).
      shape = stuck(this.ctx, shape, startTarget, this.targetAt(shape.x2, shape.y2));
    }
    if (shape && Math.hypot(end.x - pressed.x, end.y - pressed.y) * this.ctx.view().zoom >= MIN_DRAG_PIXELS) {
      this.ctx.commit({ kind: "add", items: [{ object: shape, index: this.ctx.board.objects.length }] });
    }
    this.ctx.previewChanged();
  }

  cancel(): void {
    this.drag = null;
    this.ctx.previewChanged();
  }

  shiftChanged(shift: boolean): void {
    if (!this.drag) return;
    this.drag.shift = shift;
    this.ctx.previewChanged();
  }

  preview(c: CanvasRenderingContext2D): void {
    const shape = this.shape();
    if (!shape) return;
    drawObject(c, shape, this.ctx.measure);
    if (shape.type === "connector") {
      const target = this.targetAt(shape.x2, shape.y2);
      if (target) drawHighlight(c, target, this.ctx.measure, this.ctx.view().zoom);
    } else if (this.drag && !this.drag.freely) drawGuides(c, guidesOf(shape, this.drag.targets.boxes), this.ctx.view().zoom);
  }

  previewObjects(): (ConnectorObject | ShapeObject)[] {
    const shape = this.shape();
    return shape ? [shape] : [];
  }

  /** The object a line's end at (x, y) sticks to; boxes and ellipses have none. */
  private targetAt(x: number, y: number): Target | null {
    if (this.kind !== "line" && this.kind !== "arrow") return null;
    return stickTarget(this.ctx, x, y);
  }

  busy(): boolean {
    return this.drag !== null;
  }

  private snapped(p: Point, targets: SnapTargets): Point {
    return snapCorner(p, targets, SNAP_REACH / this.ctx.view().zoom);
  }

  /** Where the drag ends on the board: snapped, unless Ctrl is held or it would leave a box
   * without a width or a height. */
  private endPoint(): Point {
    const { start, end, freely, shift, targets } = this.drag!;
    if (freely) return end;
    if (this.kind !== "shape") return shift || this.targetAt(end.x, end.y) ? end : this.snapped(end, targets);
    const to = this.snapped(end, targets);
    return { x: to.x === start.x ? end.x : to.x, y: to.y === start.y ? end.y : to.y };
  }

  /** The shape the current drag would make. */
  private shape(): ConnectorObject | ShapeObject | null {
    if (!this.drag) return null;
    const { id, start, shift, style } = this.drag;
    const end = this.endPoint();
    const { color, width } = style;
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    if (this.kind === "line" || this.kind === "arrow") {
      if (shift) [dx, dy] = constrainLine(dx, dy);
      const line: ConnectorObject = { id, type: "connector", x1: start.x, y1: start.y, x2: start.x + dx, y2: start.y + dy, color, width };
      return reconnected(line, style.connector) as ConnectorObject;
    }
    if (shift) [dx, dy] = constrainBox(dx, dy);
    const shape: ShapeObject = { id, type: "shape", shape: style.shapeKind, ...normaliseBox(start.x, start.y, dx, dy), color, width };
    if (style.fill !== null) shape.fill = style.fill;
    if (style.outline !== "solid") shape.outline = style.outline;
    return shape;
  }
}
