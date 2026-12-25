// Line, arrow, the shape tool and the frame tool: drag from one point to another (shape-tools and
// frames specs). The shape tool draws the kind, fill and outline of the style; a polygon it draws
// click by click (polygonDraft.ts).
import type { Change, Op } from "../board";
import { takesWords } from "../connectorText";
import { STICK_REACH, targetAt, withEndOn, type Target } from "../connectors";
import { adopted, frameAround, nextFrameName } from "../frames";
import { constrainBox, normaliseBox } from "../geometry";
import { isEven } from "../shapes";
import { newTextOn, reconnected, reshaped } from "../style";
import { newId } from "../ids";
import { MIN_CORNERS } from "../polygon";
import { smallestSquares, squaresGrid } from "../layoutGrid";
import { drawObject } from "../render";
import { drawGuides, guidesOf, SNAP_REACH, snapCorner, snapEnd, withGridAround, type SnapTargets } from "../snap";
import type { Style } from "../style";
import type { Box } from "../box";
import type { ConnectorObject, FrameObject, ShapeObject } from "../types";
import { drawLine, drawPlace, drawPoints, endingAt, endingHints, endsExactly, stickAt, type Ending, type Stick } from "./dots";
import { drawHighlight, SELECTION_COLOR } from "./handles";
import { snapHints, type KeyHint } from "./keyHints";
import { PolygonDraft } from "./polygonDraft";
import { placesFreely, type DrawingKey, type Held, type HeldKeys, type Point, type Tool, type ToolContext } from "./tool";

export type DragKind = "line" | "arrow" | "shape" | "frame";

/** Drags shorter than this many screen pixels add no shape. */
export const MIN_DRAG_PIXELS = 3;

/** The object an end of a line at (x, y) would stick to (connectors spec). */
function stickTarget(ctx: ToolContext, x: number, y: number): Target | null {
  return targetAt(ctx.board.objects, x, y, STICK_REACH / ctx.view().zoom, ctx.measure, ctx.editing);
}

/** `line`, recognised from a pen stroke, with the help that both ends of a line drawn with the line tool get
 * (connectors spec): onto the connection points close by, else stuck to what they are on. */
export function stuckAsDrawn(ctx: ToolContext, line: ConnectorObject): ConnectorObject {
  const ends = (freely: boolean) => [stickAt(ctx, { x: line.x1, y: line.y1 }, freely), stickAt(ctx, { x: line.x2, y: line.y2 }, freely)] as const;
  let [start, end] = ends(false);
  // On one point nothing would be left of a short line, nor of the gap in a line with corners.
  if (start.spot && samePlace(start.point, end.point)) [start, end] = ends(true);
  return stuck(ctx, { ...line, x1: start.point.x, y1: start.point.y, x2: end.point.x, y2: end.point.y }, start.target, end.target);
}

const samePlace = (a: Point, b: Point): boolean => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;

/** `line` with its ends stuck to `start` and `end` where they are given, and drawn at that very place where
 * `exact` says so. */
function stuck(ctx: ToolContext, line: ConnectorObject, start: Target | null, end: Target | null, exact = { start: false, end: false }): ConnectorObject {
  let out = line;
  if (start) out = withEndOn(out, "start", start, ctx.measure, exact.start);
  if (end) out = withEndOn(out, "end", end, ctx.measure, exact.end);
  return out;
}

export class ShapeTool implements Tool {
  readonly cursor = "crosshair";
  /** `start` is snapped, `pressed` is where the pointer went down, from where the drag is measured; `freely`: Ctrl is held, so the
   * end does not snap. `startExact`: it was held at the press, so the start is drawn at its very place. */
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
    startExact: boolean;
  } | null = null;

  readonly readsKeys = true;

  /** Where the pointer rests before a line is drawn, and what is marked for it: the object the start
   * will stick to, and its connection points (connectors spec). */
  private over: { p: Point; held: Held } | null = null;
  private marked = "";

  /** Owns the field while the text of a new arrow is written. */
  private writing: Tool | null = null;

  private readonly polygon: PolygonDraft;
  /** The press before closed a polygon, so that this one may be the second of a double-click. */
  private justClosed = false;

  constructor(
    private readonly ctx: ToolContext,
    readonly kind: DragKind,
  ) {
    this.polygon = new PolygonDraft(ctx, (box) => this.styled(newId(), box));
  }

  /** The polygon being drawn, or null when the tool draws something else, as after another shape was
   * chosen, which gives it up. */
  private drafted(): PolygonDraft | null {
    if (this.kind === "shape" && this.ctx.style().shapeKind === "polygon") return this.polygon;
    this.polygon.giveUp();
    return null;
  }

  /** Adds the polygon that was closed. */
  private addPolygon(polygon: ShapeObject): void {
    this.ctx.commit({ kind: "add", items: [{ object: polygon, index: this.ctx.board.objects.length }] });
    this.ctx.used(polygon.id);
  }

  takesKey(key: DrawingKey): boolean {
    const draft = this.drafted();
    if (!draft?.started) return false;
    if (key === "escape") draft.giveUp();
    else if (key === "backspace" || key === "undo") draft.back();
    else if (key === "enter") {
      const polygon = draft.closed();
      if (polygon) this.addPolygon(polygon);
    }
    return true;
  }

  /** The second click of a double-click that closed a polygon starts no other one. */
  doubleClick(): void {
    if (this.justClosed) this.polygon.giveUp();
  }

  hints(): KeyHint[] {
    if (this.polygon.started || this.polygon.pressed) return this.polygon.hints();
    if (!this.drag) return [];
    const { end, style } = this.drag;
    const targets = this.targetsNow();
    if (this.isLine) return endingHints(this.ctx, end, () => targets);
    return [...(this.evenAlways(style) ? [] : [{ keys: ["shift"], does: "equal sides" } satisfies KeyHint]), ...snapHints(targets, end)];
  }

  /** Square and Circle draw equal sides without Shift (shape-tools spec, "Square and Circle"). */
  private evenAlways(style: Style): boolean {
    return this.kind !== "frame" && isEven(style.shapeKind);
  }

  private get isLine(): boolean {
    return this.kind === "line" || this.kind === "arrow";
  }

  /** Opens the text of the connector `id` for writing, while this tool stays active. */
  write(id: string): void {
    this.finish();
    this.writing = this.ctx.openConnectorText(id, "text");
  }

  finish(): void {
    this.finishWriting();
    this.polygon.giveUp();
  }

  private finishWriting(): void {
    this.writing?.finish?.();
    this.writing = null;
  }

  viewChanged(): void {
    this.writing?.viewChanged?.();
  }

  down(p: Point, e: PointerEvent): void {
    this.finishWriting();
    const freely = placesFreely(e);
    const draft = this.drafted();
    if (draft) {
      if (draft.started) this.justClosed = false;
      draft.down(p, { shift: e.shiftKey, ctrl: freely });
      return;
    }
    const { start, targets, target } = this.startAt(p, { shift: e.shiftKey, ctrl: freely });
    this.drag = { id: newId(), pressed: p, start, end: p, shift: e.shiftKey, freely, targets, style: this.ctx.style(), startTarget: target, startExact: freely };
    this.ctx.previewChanged();
  }

  /** Where a drag pressed at `p` starts, and for a line what its start sticks to. */
  private startAt(p: Point, held: Held): { start: Point; targets: SnapTargets; stick: Stick | null; target: Target | null } {
    // An end close to a connection point goes onto it (connectors spec).
    const stick = this.isLine ? stickAt(this.ctx, p, held.ctrl || held.shift) : null;
    const at = stick?.point ?? p;
    const on = stick?.target ?? null;
    const targets = this.ctx.snapTargets(new Set());
    const start = on || held.ctrl ? at : this.snapped(at, targets);
    // The grid can bring it onto something, such as the edge of a frame.
    return { start, targets, stick, target: on ?? this.targetAt(start.x, start.y) };
  }

  hover(p: Point, held: Held): void {
    this.drafted()?.move(p, held);
    if (!this.isLine) return;
    this.over = { p, held };
    const { stick, target } = this.startAt(p, held);
    this.mark([target?.id, stick?.near?.id, stick?.spot, held.ctrl && `${p.x} ${p.y}`].join(" "));
  }

  leave(): void {
    this.polygon.leave();
    this.over = null;
    this.mark("");
  }

  private mark(now: string): void {
    if (now === this.marked) return;
    this.marked = now;
    this.ctx.previewChanged();
  }

  /** Marks what the start of a line will stick to while the pointer rests there. */
  private previewStart(c: CanvasRenderingContext2D): void {
    if (!this.over) return;
    const { stick, target } = this.startAt(this.over.p, this.over.held);
    const { zoom } = this.ctx.view();
    if (target) drawHighlight(c, target, this.ctx.measure, zoom);
    if (stick) drawPoints(c, stick, this.ctx.measure, zoom);
    // The pointer marks the place itself, so only an end that will be drawn there shows more.
    if (stick && endsExactly(stick, this.over.held.ctrl)) drawPlace(c, stick, true, zoom);
  }

  move(points: Point[], e: HeldKeys): void {
    this.drafted()?.move(points[points.length - 1], { shift: e.shiftKey, ctrl: placesFreely(e) });
    if (!this.drag) return;
    this.drag.end = points[points.length - 1];
    this.drag.shift = e.shiftKey;
    this.drag.freely = placesFreely(e);
    this.ctx.previewChanged();
  }

  up(p: Point, e: PointerEvent): void {
    const polygon = this.drafted()?.up(p, { shift: e.shiftKey, ctrl: placesFreely(e) });
    if (polygon) {
      this.justClosed = true;
      this.addPolygon(polygon);
    }
    if (!this.drag) return;
    this.drag.end = p;
    this.drag.shift = e.shiftKey;
    this.drag.freely = placesFreely(e);
    const shape = this.shape();
    const { pressed, end } = this.drag;
    this.drag = null;
    // A line with both ends on one connection point would be nothing to see.
    const nothing = shape?.type === "connector" && samePlace({ x: shape.x1, y: shape.y1 }, { x: shape.x2, y: shape.y2 });
    if (shape && !nothing && Math.hypot(end.x - pressed.x, end.y - pressed.y) * this.ctx.view().zoom >= MIN_DRAG_PIXELS) {
      if (shape.type === "frame") this.addFrame(shape);
      else this.ctx.commit({ kind: "add", items: [{ object: shape, index: this.ctx.board.objects.length }] });
      if (shape.type === "connector" && takesWords(shape)) this.ctx.offerWords(shape.id);
      if (shape.type !== "frame") this.ctx.used(shape.id);
    }
    this.ctx.previewChanged();
  }

  /** Adds `frame` with what it was drawn around in it. */
  private addFrame(frame: FrameObject): void {
    if (frame.w <= 0 || frame.h <= 0) return;
    const { board } = this.ctx;
    const items = this.adoptedBy(frame);
    const add: Op = { kind: "add", items: [{ object: frame, index: board.objects.length }] };
    this.ctx.commit(items.length ? { kind: "batch", ops: [add, { kind: "update", items }] } : add);
    this.ctx.used(frame.id);
  }

  /** The changes that put into `frame` what it will hold; an area without a width or a height holds nothing. */
  private adoptedBy(frame: FrameObject): Change[] {
    return frame.w > 0 && frame.h > 0 ? adopted(frame, this.ctx.board.objects, this.ctx.measure) : [];
  }

  cancel(): void {
    this.drag = null;
    this.polygon.letGo();
    this.ctx.previewChanged();
  }

  preview(c: CanvasRenderingContext2D): void {
    const draft = this.drafted();
    if (draft) {
      const shown = draft.shown();
      if (shown) drawObject(c, shown, this.ctx.measure);
      draft.draw(c);
      return;
    }
    const shape = this.shape();
    if (!shape) return this.previewStart(c);
    if (shape.type === "frame") {
      // Only its edge: it will lie below what is there.
      c.save();
      c.strokeStyle = SELECTION_COLOR;
      c.lineWidth = 1 / this.ctx.view().zoom;
      c.strokeRect(shape.x, shape.y, shape.w, shape.h);
      c.restore();
      // What it will hold (frames spec).
      for (const { before } of this.adoptedBy(shape)) drawHighlight(c, before, this.ctx.measure, this.ctx.view().zoom);
    } else if (shape.type === "shape") drawObject(c, shape, this.ctx.measure);
    if (shape.type === "connector") {
      // As it will be: up to the outline of what an end sticks to, or to its place in it.
      drawLine(c, shape, this.ctx.board.objects, this.ctx.measure);
      const ending = this.ending();
      for (const target of new Set([this.drag!.startTarget, ending.target])) if (target) drawHighlight(c, target, this.ctx.measure, this.ctx.view().zoom);
      drawGuides(c, ending.guides, this.ctx.view().zoom);
      drawPoints(c, ending, this.ctx.measure, this.ctx.view().zoom);
      drawPlace(c, ending, ending.exact, this.ctx.view().zoom);
    } else if (this.drag && !this.drag.freely) drawGuides(c, guidesOf(shape, this.targetsNow()), this.ctx.view().zoom);
  }

  previewObjects(): (ConnectorObject | ShapeObject | FrameObject)[] {
    // Two corners are no polygon yet that a browser would draw (objects/shape.ts).
    const shown = this.drafted()?.shown();
    if (shown) return shown.corners!.length < MIN_CORNERS ? [] : [shown];
    const shape = this.shape();
    return shape ? [shape] : [];
  }

  /** Where the end of the line being drawn goes. */
  private ending(): Ending {
    const { start, end, shift, freely, targets } = this.drag!;
    return endingAt(this.ctx, end, start, shift, freely, () => targets);
  }

  /** The object a line's end at (x, y) sticks to; boxes and ellipses have none. */
  private targetAt(x: number, y: number): Target | null {
    if (!this.isLine) return null;
    return stickTarget(this.ctx, x, y);
  }

  busy(): boolean {
    return this.drag !== null || this.polygon.pressed;
  }

  begun(): boolean {
    return this.drafted()?.started ?? false;
  }

  private snapped(p: Point, targets: SnapTargets): Point {
    // A line's ends stick to objects instead of lining up with them (connectors spec).
    if (this.isLine) return snapEnd(p, targets);
    return snapCorner(p, targets, SNAP_REACH / this.ctx.view().zoom);
  }

  /** What the end of the drag snaps to. For a frame it is the grid around the frame as it is now. */
  private targetsNow(): SnapTargets {
    const { start, end, shift, targets } = this.drag!;
    if (this.kind !== "frame") return targets;
    const size: [number, number] = [end.x - start.x, end.y - start.y];
    const box = normaliseBox(start.x, start.y, ...(shift ? constrainBox(...size) : size));
    return withGridAround(targets, box, box.w * box.h);
  }

  /** Where the drag ends on the board: snapped, unless Ctrl is held or it would leave a box
   * without a width or a height. Of a line, `ending` says it. */
  private endPoint(): Point {
    const { start, end, freely } = this.drag!;
    if (freely) return end;
    const to = this.snapped(end, this.targetsNow());
    return { x: to.x === start.x ? end.x : to.x, y: to.y === start.y ? end.y : to.y };
  }

  /** The shape the current drag would make, a line with its ends stuck to what they are drawn on
   * (connectors spec). */
  private shape(): ConnectorObject | ShapeObject | FrameObject | null {
    if (!this.drag) return null;
    const { id, start, shift, style, startTarget, startExact } = this.drag;
    const ending = this.isLine ? this.ending() : null;
    const end = ending?.point ?? this.endPoint();
    const { color, width } = style;
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    if (ending) {
      const line: ConnectorObject = { id, type: "connector", x1: start.x, y1: start.y, x2: start.x + dx, y2: start.y + dy, color, width, ...newTextOn("connector", style) };
      return stuck(this.ctx, reconnected(line, style.connector) as ConnectorObject, startTarget, ending.target, { start: startExact, end: ending.exact });
    }
    if (shift || this.evenAlways(style)) [dx, dy] = constrainBox(dx, dy);
    const box = normaliseBox(start.x, start.y, dx, dy);
    if (this.kind === "frame") {
      // It begins with the squares that show there, so that nothing changes where it is drawn (frames spec).
      const { objects } = this.ctx.board;
      const grid = this.ctx.board.grid();
      const around = frameAround(objects, box.x + box.w / 2, box.y + box.h / 2, box.w * box.h);
      const squares = around ? smallestSquares(around.grids) : grid.on ? squaresGrid(grid.step) : null;
      return { id, type: "frame", ...box, name: nextFrameName(objects), ...(squares && { grids: [{ ...squares }] }) };
    }
    return this.styled(id, box, style);
  }

  /** A shape on `box` in `style`, of the kind that is chosen there. */
  private styled(id: string, box: Box & Pick<ShapeObject, "corners">, style: Style = this.ctx.style()): ShapeObject {
    const { color, width } = style;
    // The rounded box is a rectangle with round corners (ADR-6HVT8MTV).
    const shape = reshaped({ id, type: "shape", shape: box.corners ? "polygon" : "rect", ...box, color, width, ...newTextOn("shape", style) }, style.shapeKind) as ShapeObject;
    if (style.fill !== null) shape.fill = style.fill;
    if (style.outline !== "solid") shape.outline = style.outline;
    return shape;
  }
}
