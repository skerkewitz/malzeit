// The eraser: removes the topmost object the pointer touches that is neither locked nor a frame; a drag goes by the
// board as it was at the press (ADR-6J5DN9X4) and is one undo step. Before the press, what it would remove shows
// faint (eraser spec).
import type { Placed } from "../board";
import { isFrame, uncovered } from "../frames";
import { tabsOf } from "../hidden";
import { Groups } from "../groups";
import { hits } from "../hit";
import type { BoardObject } from "../types";
import type { Point, Tool, ToolContext } from "./tool";

/** How far from an object's line, in screen pixels, the eraser still reaches. */
export const ERASER_REACH = 6;

const CIRCLE =
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">` +
  `<circle cx="8" cy="8" r="${ERASER_REACH}" fill="white" fill-opacity="0.6" stroke="black" stroke-width="1"/></svg>`;

/** The place at the share `t` of the way from `a` to `b`. */
const between = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export class EraserTool implements Tool {
  readonly cursor = `url("data:image/svg+xml,${encodeURIComponent(CIRCLE)}") 8 8, crosshair`;
  /** `before`: the objects at the press, and `groups` their groups; `removed`: what the drag took, by id. */
  private drag: { last: Point; removed: Map<string, Placed>; before: readonly BoardObject[]; groups: Groups } | null = null;
  /** Where the pointer rests, and what shows faint for it. */
  private over: Point | null = null;
  private faint = "";

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point): void {
    const before = [...this.ctx.board.objects];
    this.drag = { last: p, removed: new Map(), before, groups: new Groups(before) };
    this.eraseAlong(p, p);
  }

  move(points: Point[]): void {
    if (!this.drag) return;
    for (const p of points) {
      const { last } = this.drag;
      const pieces = Math.max(1, Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / this.reach()));
      for (let i = 0; i < pieces; i++) this.eraseAlong(between(last, p, i / pieces), between(last, p, (i + 1) / pieces));
      this.drag.last = p;
    }
  }

  up(): void {
    this.endDrag();
  }

  cancel(): void {
    this.endDrag();
  }

  /** What was erased is still on the shared board, which the engine shows again. */
  giveUp(): void {
    this.drag = null;
  }

  preview(): void {}

  hover(p: Point): void {
    this.over = p;
    this.showFaint();
  }

  leave(): void {
    this.over = null;
    this.showFaint();
  }

  /** Looked up anew for every drawing, since an undo or someone else can change what is there. */
  fading(): ReadonlySet<string> {
    if (!this.over || this.drag) return new Set();
    const { objects } = this.ctx.board;
    const top = this.topmost(objects, new Groups(objects), this.over);
    return new Set(top && [top.id]);
  }

  private showFaint(): void {
    const now = [...this.fading()].join(" ");
    if (now === this.faint) return;
    this.faint = now;
    this.ctx.sceneChanged();
  }

  busy(): boolean {
    return this.drag !== null;
  }

  private reach(): number {
    return ERASER_REACH / this.ctx.view().zoom;
  }

  private touches(o: BoardObject, p: Point, reach = this.reach()): boolean {
    return hits(o, p.x, p.y, reach, this.ctx.measure);
  }

  /** Neither a frame, which would take all it holds with it (frames spec), nor what is locked or being written. */
  private takes(o: BoardObject, groups: Groups): boolean {
    return !isFrame(o) && !this.ctx.editing.has(o.id) && !groups.locked(o.id);
  }

  /** What the eraser takes of `objects` at `p`: the topmost it touches there. */
  private topmost(objects: readonly BoardObject[], groups: Groups, p: Point, onTab = tabsOf(objects, this.ctx.measure, this.ctx.view().zoom)): BoardObject | null {
    const seen = uncovered(objects, p.x, p.y, onTab);
    for (let i = seen.length - 1; i >= 0; i--) if (this.takes(seen[i], groups) && this.touches(seen[i], p)) return seen[i];
    return null;
  }

  /** Erases on the way from `from` to `to`, which is no longer than the reach: at every screen pixel of it, so that of
   * lines close together none is left out because another was on top where the eraser looked. */
  private eraseAlong(from: Point, to: Point): void {
    if (!this.drag) return;
    const { before, groups } = this.drag;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const middle = between(from, to, 0.5);
    // One look at the whole board for all of the way: what can be on top somewhere on it, and the frames, which hide.
    const near: BoardObject[] = [];
    for (let i = before.length - 1; i >= 0; i--) {
      const o = before[i];
      if (isFrame(o)) near.push(o);
      else if (this.takes(o, groups) && this.touches(o, middle, this.reach() + length / 2)) {
        near.push(o);
        // Touched all along the way: nothing below it is ever on top.
        if (this.touches(o, middle, this.reach() - length / 2)) break;
      }
    }
    near.reverse();
    const onTab = tabsOf(near, this.ctx.measure, this.ctx.view().zoom);
    const steps = Math.max(1, Math.ceil(length * this.ctx.view().zoom));
    for (let i = 1; i <= steps; i++) {
      const p = between(from, to, i / steps);
      const top = this.topmost(near, groups, p, onTab);
      if (top) this.erase(top, p);
    }
  }

  /** Takes `o`, an object of the board at the press, off the present board, if it is still there at `p`. */
  private erase(o: BoardObject, p: Point): void {
    if (!this.drag) return;
    const { objects } = this.ctx.board;
    const at = objects.findIndex((x) => x.id === o.id);
    if (at < 0) return;
    // Someone else can have moved or locked it since the press.
    const now = objects[at];
    if (now !== o && (now.locked || !this.touches(now, p))) return;
    objects.splice(at, 1);
    this.drag.removed.set(now.id, { object: now, index: this.drag.before.indexOf(o) });
    this.ctx.sceneChanged();
  }

  private endDrag(): void {
    if (!this.drag) return;
    const { removed } = this.drag;
    this.drag = null;
    // What someone deleted and brought back meanwhile shows again, and stays.
    for (const o of this.ctx.board.objects) removed.delete(o.id);
    if (removed.size) this.ctx.record({ kind: "remove", items: [...removed.values()].sort((a, b) => a.index - b.index) });
  }
}
