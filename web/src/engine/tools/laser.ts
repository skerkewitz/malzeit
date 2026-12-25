// The laser pointer: a drag draws a trail that fades by itself, to circle or underline something while explaining it
// (laser-pointer spec). It changes nothing on the board.
import type { OwnTrails } from "../laser";
import type { Point, Tool, ToolContext } from "./tool";

/** How far the pointer moves, in screen pixels, before the trail gets another point. */
const APART = 1.5;

/** The mouse pointer: a dot of light in `color`. */
export const laserCursor = (color: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="${color}" fill-opacity="0.25"/>` +
      `<circle cx="12" cy="12" r="5" fill="${color}" stroke="white" stroke-width="1.5"/></svg>`,
  )}") 12 12, crosshair`;

export class LaserTool implements Tool {
  /** Where the last point of the trail being drawn is, or null. */
  private last: Point | null = null;

  constructor(
    private readonly ctx: ToolContext,
    private readonly trails: OwnTrails,
    private readonly color: () => string,
  ) {}

  get cursor(): string {
    return laserCursor(this.color());
  }

  down(p: Point): void {
    this.last = p;
    this.trails.begin(p, performance.now());
    this.ctx.previewChanged();
  }

  move(points: Point[]): void {
    const apart = APART / this.ctx.view().zoom;
    const added: Point[] = [];
    for (const p of points) {
      if (!this.last || Math.hypot(p.x - this.last.x, p.y - this.last.y) < apart) continue;
      added.push(p);
      this.last = p;
    }
    if (added.length === 0) return;
    this.trails.add(added, performance.now());
    this.ctx.previewChanged();
  }

  up(): void {
    if (!this.last) return;
    this.last = null;
    this.trails.end(performance.now());
    this.ctx.previewChanged();
  }

  cancel(): void {
    this.up();
  }

  giveUp(): void {
    if (!this.last) return;
    this.last = null;
    this.trails.drop(performance.now());
    this.ctx.previewChanged();
  }

  /** The trails outlast the drag and the tool, so the live layer draws them itself (layers.ts). */
  preview(): void {}

  busy(): boolean {
    return this.last !== null;
  }
}
