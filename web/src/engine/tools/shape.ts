// Line, arrow, the shape tool and the frame tool: drag from one point to another (shape-tools and
// frames specs). The shape tool draws the kind, fill and outline of the style.
import type { Op } from "../board";
import { takesWords } from "../connectorText";
import { bindTo, STICK_REACH, targetAt, type Target } from "../connectors";
import { adopted, nextFrameName } from "../frames";
import { constrainBox, constrainLine, normaliseBox } from "../geometry";
import { isEven } from "../shapes";
import { reconnected, reshaped } from "../style";
import { newId } from "../ids";
import { squaresGrid } from "../layoutGrid";
import { drawObject } from "../render";
import { drawGuides, guidesOf, guidesOfEnd, SNAP_REACH, snapCorner, snapEnd, type SnapTargets } from "../snap";
import type { Style } from "../style";
import type { ConnectorObject, FrameObject, ShapeObject } from "../types";
import { drawPoints, stickAt } from "./dots";
import { drawHighlight, SELECTION_COLOR } from "./handles";
import { placesFreely, type Point, type Tool, type ToolContext } from "./tool";

export type DragKind = "line" | "arrow" | "shape" | "frame";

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

  /** Owns the field while the text of a new arrow is written. */
  private writing: Tool | null = null;

  constructor(
    private readonly ctx: ToolContext,
    readonly kind: DragKind,
  ) {}

  private get isLine(): boolean {
    return this.kind === "line" || this.kind === "arrow";
  }

  /** Opens the text of the connector `id` for writing, while this tool stays active. */
  write(id: string): void {
    this.finish();
    this.writing = this.ctx.openConnectorText(id, "text");
  }

  finish(): void {
    this.writing?.finish?.();
    this.writing = null;
  }

  viewChanged(): void {
    this.writing?.viewChanged?.();
  }

  down(p: Point, e: PointerEvent): void {
    this.finish();
    // An end close to a connection point goes onto it (connectors spec).
    if (this.isLine) p = stickAt(this.ctx, p, placesFreely(e) || e.shiftKey).point;
    const startTarget = this.targetAt(p.x, p.y);
    const targets = this.ctx.snapTargets(new Set(), this.kind === "frame");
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
      if (shape.type === "frame") this.addFrame(shape);
      else this.ctx.commit({ kind: "add", items: [{ object: shape, index: this.ctx.board.objects.length }] });
      if (shape.type === "connector" && takesWords(shape)) this.ctx.offerWords(shape.id);
    }
    this.ctx.previewChanged();
  }

  /** Adds `frame` with what it was drawn around in it, and selects it. */
  private addFrame(frame: FrameObject): void {
    // An area without a width or a height holds nothing.
    if (frame.w <= 0 || frame.h <= 0) return;
    const { board, measure } = this.ctx;
    const items = adopted(frame, board.objects, measure);
    const add: Op = { kind: "add", items: [{ object: frame, index: board.objects.length }] };
    this.ctx.commit(items.length ? { kind: "batch", ops: [add, { kind: "update", items }] } : add);
    this.ctx.selectNew(frame.id);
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
    if (shape.type === "frame") {
      // Only its edge: it will lie below what is there.
      c.save();
      c.strokeStyle = SELECTION_COLOR;
      c.lineWidth = 1 / this.ctx.view().zoom;
      c.strokeRect(shape.x, shape.y, shape.w, shape.h);
      c.restore();
    } else drawObject(c, shape, this.ctx.measure);
    if (shape.type === "connector") {
      const target = this.targetAt(shape.x2, shape.y2);
      if (target) drawHighlight(c, target, this.ctx.measure, this.ctx.view().zoom);
      else if (this.drag && !this.drag.freely && !this.drag.shift) drawGuides(c, guidesOfEnd({ x: shape.x2, y: shape.y2 }, this.drag.targets), this.ctx.view().zoom);
      if (this.drag && !this.drag.shift) drawPoints(c, stickAt(this.ctx, this.drag.end, this.drag.freely), this.ctx.measure, this.ctx.view().zoom);
    } else if (this.drag && !this.drag.freely) drawGuides(c, guidesOf(shape, this.drag.targets), this.ctx.view().zoom);
  }

  previewObjects(): (ConnectorObject | ShapeObject | FrameObject)[] {
    const shape = this.shape();
    return shape ? [shape] : [];
  }

  /** The object a line's end at (x, y) sticks to; boxes and ellipses have none. */
  private targetAt(x: number, y: number): Target | null {
    if (!this.isLine) return null;
    return stickTarget(this.ctx, x, y);
  }

  busy(): boolean {
    return this.drag !== null;
  }

  private snapped(p: Point, targets: SnapTargets): Point {
    // A line's ends stick to objects instead of lining up with them (connectors spec).
    if (this.isLine) return snapEnd(p, targets);
    return snapCorner(p, targets, SNAP_REACH / this.ctx.view().zoom);
  }

  /** Where the drag ends on the board: snapped, unless Ctrl is held or it would leave a box
   * without a width or a height. */
  private endPoint(): Point {
    const { start, end, freely, shift, targets } = this.drag!;
    if (freely) return end;
    if (this.isLine && !shift) {
      const stick = stickAt(this.ctx, end, freely);
      if (stick.side) return stick.point;
    }
    if (this.isLine) return shift || this.targetAt(end.x, end.y) ? end : this.snapped(end, targets);
    const to = this.snapped(end, targets);
    return { x: to.x === start.x ? end.x : to.x, y: to.y === start.y ? end.y : to.y };
  }

  /** The shape the current drag would make. */
  private shape(): ConnectorObject | ShapeObject | FrameObject | null {
    if (!this.drag) return null;
    const { id, start, shift, style } = this.drag;
    const end = this.endPoint();
    const { color, width } = style;
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    if (this.isLine) {
      if (shift) [dx, dy] = constrainLine(dx, dy);
      const line: ConnectorObject = { id, type: "connector", x1: start.x, y1: start.y, x2: start.x + dx, y2: start.y + dy, color, width, ...(style.textMarkdown && { markdown: true }) };
      return reconnected(line, style.connector) as ConnectorObject;
    }
    // Square and Circle draw equal sides without Shift (shape-tools spec, "Square and Circle").
    if (shift || (this.kind !== "frame" && isEven(style.shapeKind))) [dx, dy] = constrainBox(dx, dy);
    const box = normaliseBox(start.x, start.y, dx, dy);
    if (this.kind === "frame") {
      // It begins with the board's grid, so that nothing changes where it is drawn (frames spec).
      const grid = this.ctx.board.grid();
      return { id, type: "frame", ...box, name: nextFrameName(this.ctx.board.objects), ...(grid.on && { grids: [squaresGrid(grid.step)] }) };
    }
    // The rounded box is a rectangle with round corners (ADR-6HVT8MTV).
    const shape = reshaped({ id, type: "shape", shape: "rect", ...box, color, width }, style.shapeKind) as ShapeObject;
    if (style.fill !== null) shape.fill = style.fill;
    if (style.outline !== "solid") shape.outline = style.outline;
    if (style.textMarkdown) shape.markdown = true;
    return shape;
  }
}
