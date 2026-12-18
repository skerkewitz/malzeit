/** A freehand stroke. `points` is a flat list x0, y0, x1, y1, ... in canvas units (ADR-6HK9Y5RS). */
export interface Stroke {
  id: string;
  type: "stroke";
  points: number[];
  width: number;
  color: string;
}

/** What part of the canvas the window shows: canvas point p appears at (p - (x, y)) * zoom. */
export interface View {
  x: number;
  y: number;
  zoom: number;
}
