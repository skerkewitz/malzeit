// A polygon being drawn: its corners, set click by click until one closes it (shape-tools spec, "Draw
// a polygon"). The shape tool hands it what the pointer and the keys do while the polygon is chosen.
import { constrainLine } from "../geometry";
import { encloses, MAX_CORNERS, polygonThrough, type Cornered, type CornerPoint } from "../polygon";
import { drawGuides, guidesOf, SNAP_REACH, snapCorner, type SnapTargets } from "../snap";
import type { Box } from "../box";
import type { ShapeObject } from "../types";
import { HANDLE_REACH, HANDLE_SIZE, SELECTION_COLOR } from "./handles";
import { snapHints, type KeyHint } from "./keyHints";
import type { Held, Point, ToolContext } from "./tool";

export class PolygonDraft {
  private corners: CornerPoint[] = [];
  /** Where the pointer is, which keys are held, and what the next corner snaps to. */
  private at: { p: Point; held: Held } | null = null;
  private targets: SnapTargets | null = null;
  /** What the press that has not come up yet does. */
  private press: "corner" | "close" | "nothing" | null = null;

  constructor(
    private readonly ctx: ToolContext,
    /** The polygon with its corners on `box`, in the style of now. */
    private readonly made: (box: Box & Cornered) => ShapeObject,
  ) {}

  get started(): boolean {
    return this.corners.length > 0;
  }

  get pressed(): boolean {
    return this.press !== null;
  }

  down(p: Point, held: Held): void {
    const { boxes, grid } = this.ctx.snapTargets(new Set());
    // Its own corners are something to line up with too.
    this.targets = { boxes: [...boxes, ...this.corners.map(({ x, y }) => ({ x, y, w: 0, h: 0 }))], grid };
    this.at = { p, held };
    const closes = this.closes();
    if (closes) this.press = "close";
    else if (this.corners.length >= MAX_CORNERS || this.on(this.corners[this.corners.length - 1])) this.press = "nothing";
    else this.press = "corner";
    this.ctx.previewChanged();
  }

  /** The pointer is at `p`, with or without the button pressed. */
  move(p: Point, held: Held): void {
    this.at = { p, held };
    if (this.started || this.press) this.ctx.previewChanged();
  }

  /** The button came up: the polygon when that closed it. */
  up(p: Point, held: Held): ShapeObject | null {
    this.at = { p, held };
    const { press } = this;
    if (press === "corner") this.corners.push(this.next()!);
    this.press = null;
    this.ctx.previewChanged();
    return press === "close" ? this.closed() : null;
  }

  /** The press ended without a release: it sets no corner. */
  letGo(): void {
    this.press = null;
    this.ctx.previewChanged();
  }

  leave(): void {
    this.at = null;
    if (this.started) this.ctx.previewChanged();
  }

  /** Takes back the last corner. */
  back(): void {
    this.corners.pop();
    this.ctx.previewChanged();
  }

  giveUp(): void {
    if (!this.started && !this.press) return;
    this.corners = [];
    this.press = null;
    this.ctx.previewChanged();
  }

  /** The polygon through the corners set so far, which ends the drawing; null while they enclose
   * nothing. */
  closed(): ShapeObject | null {
    if (!this.canClose()) return null;
    const polygon = this.made(polygonThrough(this.corners));
    this.giveUp();
    return polygon;
  }

  /** What a click where the pointer is would leave, or null while that is no more than a point. */
  shown(): ShapeObject | null {
    const next = this.open() ? this.next() : null;
    const points = next ? [...this.corners, next] : this.corners;
    return points.length > 1 ? this.made(polygonThrough(points)) : null;
  }

  draw(c: CanvasRenderingContext2D): void {
    if (!this.started) return;
    const { zoom } = this.ctx.view();
    const closes = this.closes();
    const next = this.open() ? this.next() : null;
    if (next && this.targets && !this.at!.held.ctrl && !this.at!.held.shift) drawGuides(c, guidesOf({ x: next.x, y: next.y, w: 0, h: 0 }, this.targets), zoom);
    c.save();
    c.strokeStyle = SELECTION_COLOR;
    c.lineWidth = 1 / zoom;
    this.corners.forEach((p, i) => {
      // The first is where a click closes the polygon.
      const first = i === 0;
      c.fillStyle = first && closes ? SELECTION_COLOR : "#fff";
      c.beginPath();
      c.arc(p.x, p.y, (HANDLE_SIZE / 2 + (first ? (closes ? 3 : 1) : -1)) / zoom, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    });
    c.restore();
  }

  /** The keys that `next` reads, and those of ShapeTool.takesKey. */
  hints(): KeyHint[] {
    const more = this.corners.length < MAX_CORNERS;
    const hints: KeyHint[] = [];
    if (this.started && more) hints.push({ keys: ["shift"], does: "steps of 45°" });
    if (this.started && more) hints.push({ keys: ["alt"], does: "smooth corner" });
    // Its own corners are something to snap to as well.
    if (this.started && more) hints.push({ keys: ["ctrl"], does: "snap to nothing" });
    else if (more && this.press && this.targets && this.at) hints.push(...snapHints(this.targets, this.at.p));
    if (this.canClose()) hints.push({ keys: ["enter", "double-click"], does: "finish" });
    if (this.started) hints.push({ keys: ["backspace", "undo"], does: "take back a corner" }, { keys: ["escape"], does: "give up" });
    return hints;
  }

  /** Whether a click where the pointer is could set another corner. */
  private open(): boolean {
    return this.started && this.corners.length < MAX_CORNERS && !this.closes();
  }

  private canClose(): boolean {
    return encloses(this.corners, 1 / this.ctx.view().zoom);
  }

  /** Whether a click where the pointer is closes the polygon: on its first corner, or once more on its
   * last, as the second click of a double-click is. */
  private closes(): boolean {
    return this.canClose() && (this.on(this.corners[0]) || this.on(this.corners[this.corners.length - 1]));
  }

  /** Whether the pointer is on `corner`, or snaps to it. */
  private on(corner: Point | undefined): boolean {
    const next = this.next();
    if (!corner || !this.at || !next) return false;
    const near = (p: Point, reach: number) => Math.hypot(p.x - corner.x, p.y - corner.y) * this.ctx.view().zoom <= reach;
    return near(this.at.p, HANDLE_REACH) || near(next, 0.5);
  }

  /** The corner a click would set: a smooth one with Alt. */
  private next(): CornerPoint | null {
    const place = this.nextPlace();
    return place && { x: place.x, y: place.y, ...(this.at?.held.alt && { smooth: true as const }) };
  }

  /** Where a click would set the next corner: snapped, unless Ctrl is held; with Shift in the nearest
   * multiple of 45° from the last one. */
  private nextPlace(): Point | null {
    if (!this.at) return null;
    const { p, held } = this.at;
    const last = this.corners[this.corners.length - 1];
    if (held.shift && last) {
      const [dx, dy] = constrainLine(p.x - last.x, p.y - last.y);
      return { x: last.x + dx, y: last.y + dy };
    }
    return held.ctrl || !this.targets ? p : snapCorner(p, this.targets, SNAP_REACH / this.ctx.view().zoom);
  }
}
