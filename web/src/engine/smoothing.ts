// Turns the positions a mouse reports into the points of a stroke (see design.md, Smoothing).

export interface PenSettings {
  /** How strongly the pen tip lags behind the pointer: 0 follows it exactly, near 1 lags a lot. */
  smoothing: number;
  /** Points closer than this many screen pixels to the previous one are dropped. */
  minDistance: number;
  /** Stroke width in canvas units. */
  width: number;
}

// First guesses; the right values are found with the tuning panel (open question in design.md).
export const DEFAULT_PEN: PenSettings = { smoothing: 0.5, minDistance: 1.5, width: 3 };

export const PEN_LIMITS = {
  smoothing: { min: 0, max: 0.95, step: 0.05 },
  minDistance: { min: 0, max: 10, step: 0.5 },
  width: { min: 1, max: 12, step: 0.5 },
} as const;

/** Builds one stroke from pointer positions in canvas coordinates. */
export class StrokeBuilder {
  readonly points: number[];
  private tipX: number;
  private tipY: number;
  private rawX: number;
  private rawY: number;

  /** `zoom` turns the minimum distance from screen pixels into canvas units. */
  constructor(
    x: number,
    y: number,
    private readonly settings: PenSettings,
    private readonly zoom: number,
  ) {
    this.points = [x, y];
    this.tipX = this.rawX = x;
    this.tipY = this.rawY = y;
  }

  /** Feeds a pointer position. Returns whether a point was added. */
  add(x: number, y: number): boolean {
    this.rawX = x;
    this.rawY = y;
    const pull = 1 - this.settings.smoothing;
    this.tipX += (x - this.tipX) * pull;
    this.tipY += (y - this.tipY) * pull;
    if (this.distanceToLast(this.tipX, this.tipY) < this.settings.minDistance / this.zoom) return false;
    this.points.push(this.tipX, this.tipY);
    return true;
  }

  /** The points so far plus the pointer's own position, so a preview reaches the pointer. */
  preview(): number[] {
    return this.withEnd(this.rawX, this.rawY);
  }

  /** Ends the stroke at the pointer's last position and returns its points. */
  finish(): number[] {
    return this.withEnd(this.rawX, this.rawY);
  }

  private withEnd(x: number, y: number): number[] {
    if (this.distanceToLast(x, y) < 1e-6) return this.points.slice();
    return [...this.points, x, y];
  }

  private distanceToLast(x: number, y: number): number {
    const n = this.points.length;
    return Math.hypot(x - this.points[n - 2], y - this.points[n - 1]);
  }
}
