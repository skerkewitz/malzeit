// The arc, a part of the ellipse that fills its box (ADR-6J3Y3344): where it starts and
// ends, and the hole in it. Its angles count from the top, clockwise, in degrees, as on a clock, on the ellipse
// as if it were a circle that was stretched with its box.
import type { ShapeObject } from "./types";

/** Where a new arc starts and ends: the range of a knob. An arc leaves these out. */
export const ARC_START = 225;
export const ARC_END = 135;
/** The largest hole the controls set, as a share of the radius; an arc holds any below 1. */
export const MAX_HOLE = 0.99;

export type Arc = Pick<ShapeObject, "arcStart" | "arcEnd" | "hole">;
type Form = Arc & Pick<ShapeObject, "shape" | "fill">;
type Point = { x: number; y: number };
type Ellipse = Pick<ShapeObject, "x" | "y" | "w" | "h">;

export const startOf = (o: Arc): number => o.arcStart ?? ARC_START;
export const endOf = (o: Arc): number => o.arcEnd ?? ARC_END;

/** How many degrees the arc runs, clockwise from its start: above 0 to 360, a full ring when it ends where it
 * starts. */
export function sweepOf(o: Arc): number {
  return (endOf(o) - startOf(o) + 360) % 360 || 360;
}

/** The hole in it as a share of the radius, which only a filled arc has. */
export const holeOf = (o: Form): number => (o.fill === undefined ? 0 : (o.hole ?? 0));

/** Whether `o` is an arc without a fill, which is a line alone. */
export const isArcLine = (o: Pick<ShapeObject, "shape" | "fill">): boolean => o.shape === "arc" && o.fill === undefined;

/** Whether `o` is an arc whose line has two ends. */
export const isOpenArc = (o: Form): boolean => isArcLine(o) && sweepOf(o) < 360;

/** `degrees` on the clock as an angle of the canvas in radians, which counts from the right. */
export const toRadians = (degrees: number): number => ((degrees - 90) * Math.PI) / 180;

/** `degrees` from 0 to below 360, to a hundredth. */
export const onClock = (degrees: number): number => (Math.round((((degrees % 360) + 360) % 360) * 100) / 100) % 360;

/** The place on the ellipse of `o` at `degrees`. */
export function placeAt({ x, y, w, h }: Ellipse, degrees: number): Point {
  const t = toRadians(degrees);
  return { x: x + (w / 2) * (1 + Math.cos(t)), y: y + (h / 2) * (1 + Math.sin(t)) };
}

/** The angle at which `p` is seen from the middle of `o`. */
export function degreesAt({ x, y, w, h }: Ellipse, p: Point): number {
  const [dx, dy] = [(p.x - x - w / 2) / (w || 1), (p.y - y - h / 2) / (h || 1)];
  return onClock((Math.atan2(dy, dx) * 180) / Math.PI + 90);
}

/** The middle of the ring `o` seen from its middle through (x, y), when that is in its hole and `o` is there. */
export function fromHole(o: Form & Ellipse, x: number, y: number): Point | null {
  const hole = holeOf(o);
  const [cx, cy, rx, ry] = [o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2];
  if (!hole || !rx || !ry || Math.hypot((x - cx) / rx, (y - cy) / ry) > hole) return null;
  const degrees = degreesAt(o, { x, y });
  if ((degrees - startOf(o) + 360) % 360 > sweepOf(o)) return null;
  const at = placeAt(o, degrees);
  return { x: cx + ((at.x - cx) * (1 + hole)) / 2, y: cy + ((at.y - cy) * (1 + hole)) / 2 };
}

const isAngle = (v: unknown): v is number => typeof v === "number" && v >= 0 && v < 360;
const isHole = (v: unknown): v is number => typeof v === "number" && v >= 0 && v < 1;

/** `arc` with what is at its default left out. */
function stored({ arcStart = ARC_START, arcEnd = ARC_END, hole = 0 }: Arc): Arc {
  return { ...(arcStart !== ARC_START && { arcStart }), ...(arcEnd !== ARC_END && { arcEnd }), ...(hole !== 0 && { hole }) };
}

/** The angles and the hole in `raw` as an arc holds them, or null when one has a value it cannot have. */
export function checkedArc({ arcStart, arcEnd, hole }: Record<keyof Arc, unknown>): Arc | null {
  if (arcStart !== undefined && !isAngle(arcStart)) return null;
  if (arcEnd !== undefined && !isAngle(arcEnd)) return null;
  if (hole !== undefined && !isHole(hole)) return null;
  return stored({ ...(arcStart !== undefined && { arcStart }), ...(arcEnd !== undefined && { arcEnd }), ...(hole !== undefined && { hole }) });
}

/** An arc with the angles and the hole of `changes`, each brought into its range; anything else is left as it is,
 * and so is everything for what is no number. */
export function rearced<T extends { type: string }>(object: T, changes: Arc): T {
  const o = object as unknown as ShapeObject;
  if (o.type !== "shape" || o.shape !== "arc" || !Object.values(changes).every((v) => v === undefined || Number.isFinite(v))) return object;
  const next = { ...o };
  delete next.arcStart;
  delete next.arcEnd;
  delete next.hole;
  const hole = changes.hole === undefined ? o.hole : Math.min(MAX_HOLE, Math.max(0, Math.round(changes.hole * 1e4) / 1e4));
  const arcStart = changes.arcStart === undefined ? startOf(o) : onClock(changes.arcStart);
  const arcEnd = changes.arcEnd === undefined ? endOf(o) : onClock(changes.arcEnd);
  return { ...next, ...stored({ arcStart, arcEnd, ...(hole !== undefined && { hole }) }) } as unknown as T;
}
