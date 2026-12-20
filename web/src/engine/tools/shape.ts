// Line, arrow and the shape tool: drag from one point to another (shape-tools spec). The shape
// tool draws the kind, fill and outline of the style.
import { bindTo, STICK_REACH, targetAt, type Target } from "../connectors";
import { constrainBox, constrainLine, normaliseBox } from "../geometry";
import { reconnected } from "../style";
import { newId } from "../ids";
import { drawObject } from "../render";
import type { Style } from "../style";
import type { LineObject, ShapeObject } from "../types";
import { drawHighlight } from "./handles";
import type { Point, Tool, ToolContext } from "./tool";

export type DragKind = "line" | "arrow" | "shape";

/** Drags shorter than this many screen pixels add no shape. */
export const MIN_DRAG_PIXELS = 3;

/** The object an end of a line at (x, y) would stick to (connectors spec). */
export function stickTarget(ctx: ToolContext, x: number, y: number): Target | null {
  return targetAt(ctx.board.objects, x, y, STICK_REACH / ctx.view().zoom, ctx.measure, ctx.editing);
}

/** `line` with its ends stuck to `start` and `end` where they are given. */
export function stuck(ctx: ToolContext, line: LineObject, start: Target | null, end: Target | null): LineObject {
  const out = { ...line };
  if (start) out.start = bindTo(start, line.x1, line.y1, ctx.measure);
  if (end) out.end = bindTo(end, line.x2, line.y2, ctx.measure);
  return out;
}

export class ShapeTool implements Tool {
  readonly cursor = "crosshair";
  private drag: { id: string; start: Point; end: Point; shift: boolean; style: Style; startTarget: Target | null } | null = null;

  constructor(
    private readonly ctx: ToolContext,
    readonly kind: DragKind,
  ) {}

  down(p: Point, e: PointerEvent): void {
    this.drag = { id: newId(), start: p, end: p, shift: e.shiftKey, style: this.ctx.style(), startTarget: this.targetAt(p.x, p.y) };
    this.ctx.previewChanged();
  }

  move(points: Point[], e: PointerEvent): void {
    if (!this.drag) return;
    this.drag.end = points[points.length - 1];
    this.drag.shift = e.shiftKey;
    this.ctx.previewChanged();
  }

  up(p: Point, e: PointerEvent): void {
    if (!this.drag) return;
    this.drag.end = p;
    this.drag.shift = e.shiftKey;
    let shape = this.shape();
    const { start, end, startTarget } = this.drag;
    this.drag = null;
    if (shape && (shape.type === "line" || shape.type === "arrow")) {
      // The ends stick to what they were drawn on (connectors spec).
      shape = stuck(this.ctx, shape, startTarget, this.targetAt(shape.x2, shape.y2));
    }
    if (shape && Math.hypot(end.x - start.x, end.y - start.y) * this.ctx.view().zoom >= MIN_DRAG_PIXELS) {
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
    if (shape.type === "line" || shape.type === "arrow") {
      const target = this.targetAt(shape.x2, shape.y2);
      if (target) drawHighlight(c, target, this.ctx.measure, this.ctx.view().zoom);
    }
  }

  previewObjects(): (LineObject | ShapeObject)[] {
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

  /** The shape the current drag would make. */
  private shape(): LineObject | ShapeObject | null {
    if (!this.drag) return null;
    const { id, start, end, shift, style } = this.drag;
    const { color, width } = style;
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    if (this.kind === "line" || this.kind === "arrow") {
      if (shift) [dx, dy] = constrainLine(dx, dy);
      const line: LineObject = { id, type: "arrow", x1: start.x, y1: start.y, x2: start.x + dx, y2: start.y + dy, color, width };
      return reconnected(line, style.connector) as LineObject;
    }
    if (shift) [dx, dy] = constrainBox(dx, dy);
    const shape: ShapeObject = { id, type: "shape", shape: style.shapeKind, ...normaliseBox(start.x, start.y, dx, dy), color, width };
    if (style.fill !== null) shape.fill = style.fill;
    if (style.outline !== "solid") shape.outline = style.outline;
    return shape;
  }
}
