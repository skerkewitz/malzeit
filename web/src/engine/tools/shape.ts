// Line, rectangle, ellipse and arrow: drag from one point to another (shape-tools spec).
import { constrainBox, constrainLine, normaliseBox } from "../geometry";
import { newId } from "../ids";
import { drawObject } from "../render";
import type { BoxObject, LineObject } from "../types";
import type { Point, Tool, ToolContext } from "./tool";

export type ShapeKind = "line" | "arrow" | "rect" | "ellipse";

/** Drags shorter than this many screen pixels add no shape. */
export const MIN_DRAG_PIXELS = 3;

export class ShapeTool implements Tool {
  readonly cursor = "crosshair";
  private drag: { start: Point; end: Point; shift: boolean; color: string; width: number } | null = null;

  constructor(
    private readonly ctx: ToolContext,
    readonly kind: ShapeKind,
  ) {}

  down(p: Point, e: PointerEvent): void {
    const { color, width } = this.ctx.style();
    this.drag = { start: p, end: p, shift: e.shiftKey, color, width };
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
    const shape = this.shape();
    const { start, end } = this.drag;
    this.drag = null;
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
    if (shape) drawObject(c, shape, this.ctx.measure);
  }

  busy(): boolean {
    return this.drag !== null;
  }

  /** The shape the current drag would make. */
  private shape(): LineObject | BoxObject | null {
    if (!this.drag) return null;
    const { start, end, shift, color, width } = this.drag;
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    if (this.kind === "line" || this.kind === "arrow") {
      if (shift) [dx, dy] = constrainLine(dx, dy);
      return { id: newId(), type: this.kind, x1: start.x, y1: start.y, x2: start.x + dx, y2: start.y + dy, color, width };
    }
    if (shift) [dx, dy] = constrainBox(dx, dy);
    return { id: newId(), type: this.kind, ...normaliseBox(start.x, start.y, dx, dy), color, width };
  }
}
