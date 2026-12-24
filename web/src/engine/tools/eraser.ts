// The eraser: removes every object the pointer touches that is neither locked nor a frame; one drag is one undo
// step. Before the press, what it would remove shows faint (eraser spec).
import type { Placed } from "../board";
import { isFrame, uncovered } from "../frames";
import { Groups } from "../groups";
import { hits } from "../hit";
import type { BoardObject } from "../types";
import type { Point, Tool, ToolContext } from "./tool";

/** How far from an object's line, in screen pixels, the eraser still reaches. */
export const ERASER_REACH = 6;

const CIRCLE =
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">` +
  `<circle cx="8" cy="8" r="${ERASER_REACH}" fill="white" fill-opacity="0.6" stroke="black" stroke-width="1"/></svg>`;

export class EraserTool implements Tool {
  readonly cursor = `url("data:image/svg+xml,${encodeURIComponent(CIRCLE)}") 8 8, crosshair`;
  private drag: { last: Point; removed: Placed[]; original: Map<string, number>; groups: Groups } | null = null;
  /** Where the pointer rests, and what shows faint for it. */
  private over: Point | null = null;
  private faint = "";

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point): void {
    // Indices before the drag, so undo puts each object back where it was.
    const original = new Map(this.ctx.board.objects.map((o, i) => [o.id, i] as [string, number]));
    this.drag = { last: p, removed: [], original, groups: new Groups(this.ctx.board.objects) };
    this.eraseAt(p);
  }

  move(points: Point[]): void {
    if (!this.drag) return;
    // Step along the path so a fast move does not jump over a thin line.
    const reach = ERASER_REACH / this.ctx.view().zoom;
    for (const p of points) {
      const { last } = this.drag;
      const steps = Math.max(1, Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / reach));
      for (let i = 1; i <= steps; i++) {
        this.eraseAt({ x: last.x + ((p.x - last.x) * i) / steps, y: last.y + ((p.y - last.y) * i) / steps });
      }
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
    const groups = new Groups(this.ctx.board.objects);
    return new Set(uncovered(this.ctx.board.objects, this.over.x, this.over.y).filter((o) => this.touches(o, this.over!, groups)).map((o) => o.id));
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

  /** Whether the eraser at `p` removes `o`. A frame is not erased: it would take all it holds with it
   * (frames spec). */
  private touches(o: BoardObject, p: Point, groups: Groups): boolean {
    return !isFrame(o) && !this.ctx.editing.has(o.id) && !groups.locked(o.id) && hits(o, p.x, p.y, ERASER_REACH / this.ctx.view().zoom, this.ctx.measure);
  }

  private eraseAt(p: Point): void {
    if (!this.drag) return;
    const objects = this.ctx.board.objects;
    let changed = false;
    const first = objects.length - uncovered(objects, p.x, p.y).length;
    for (let i = objects.length - 1; i >= first; i--) {
      const o = objects[i];
      if (this.touches(o, p, this.drag.groups)) {
        objects.splice(i, 1);
        this.drag.removed.push({ object: o, index: this.drag.original.get(o.id)! });
        changed = true;
      }
    }
    if (changed) this.ctx.sceneChanged();
  }

  private endDrag(): void {
    if (!this.drag) return;
    const { removed } = this.drag;
    this.drag = null;
    if (removed.length) this.ctx.record({ kind: "remove", items: removed.sort((a, b) => a.index - b.index) });
  }
}
