// Objects at an angle (ADR-6J3VPXSA). x, y, w and h of an object are its own box, as it is before it turns; `angle`
// is how far it turns clockwise about the middle of that box, in degrees. What asks where the object is gets
// the upright box around it from its definition (objects/turnable.ts); what works along its own sides, such as
// resizing, cropping and the ends of connectors, turns the place back and works in its own box.
import type { Box, Transform } from "./box";
import type { Turned } from "./types";

interface Place {
  x: number;
  y: number;
}

/** How far `o` is turned, in degrees from 0 to below 360. */
export function angleOf(o: object): number {
  return (o as Turned).angle ?? 0;
}

/** `angle` from 0 to below 360, without what sums of fractions leave behind. */
export function normalAngle(angle: number): number {
  return (Math.round((((angle % 360) + 360) % 360) * 1e4) / 1e4) % 360;
}

/** Whether something turned by `angle` has no side that is level. */
export const isAskew = (angle: number): boolean => angle % 90 !== 0;

/** Whether its width and height have changed places on the board. */
export const isSideways = (angle: number): boolean => Math.abs(angle % 180) === 90;

/** The cosine and sine of `angle`, exact for quarter turns, so that four of them are none. */
function direction(angle: number): [number, number] {
  if (!isAskew(angle)) return ([[1, 0], [0, 1], [-1, 0], [0, -1]] as [number, number][])[normalAngle(angle) / 90];
  const radians = (angle * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

/** `p` turned clockwise by `angle` about `about`. */
export function turnedPlace(p: Place, about: Place, angle: number): Place {
  if (angle === 0) return p;
  const [cos, sin] = direction(angle);
  const [dx, dy] = [p.x - about.x, p.y - about.y];
  return { x: about.x + dx * cos - dy * sin, y: about.y + dx * sin + dy * cos };
}

/** The same for a flat list x0, y0, x1, y1, ... */
export function turnedPoints(points: readonly number[], about: Place, angle: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < points.length; i += 2) {
    const { x, y } = turnedPlace({ x: points[i], y: points[i + 1] }, about, angle);
    out.push(x, y);
  }
  return out;
}

export function middleOf({ x, y, w, h }: Box): Place {
  return { x: x + w / 2, y: y + h / 2 };
}

/** The box around `box` after a quarter turn, or two or three, about its middle. */
export function quarterTurned(box: Box, angle: number): Box {
  if (!isSideways(angle)) return box;
  const { x, y } = middleOf(box);
  return { x: x - box.h / 2, y: y - box.w / 2, w: box.h, h: box.w };
}

/** `o` with `angle`, which is left out at 0. */
export function withAngle<T extends object>(o: T, angle: number): T {
  const { angle: _, ...rest } = o as T & Turned;
  const to = normalAngle(angle);
  return (to ? { ...rest, angle: to } : rest) as T;
}

/** `o` as it is before it turns. */
export const upright = <T extends object>(o: T): T => (angleOf(o) ? withAngle(o, 0) : o);

/** Where `p`, a place on the board, is on `o` before that turns. */
export const ownPlace = (p: Place, o: Box): Place => turnedPlace(p, middleOf(o), -angleOf(o));

/** Where `p`, a place on `o` before that turns, is on the board. */
export const boardPlace = (p: Place, o: Box): Place => turnedPlace(p, middleOf(o), angleOf(o));

/** What `box`, a part of `o` before that turns, is on the board: a box at the angle of `o`, which turns about its own middle. */
export function turnedPart(box: Box, o: Box): Box & Turned {
  const middle = middleOf(box);
  const { x, y } = boardPlace(middle, o);
  return withAngle({ ...box, x: box.x + (x - middle.x), y: box.y + (y - middle.y) }, angleOf(o));
}

/** `o`, changed in its own terms, back at the angle it had: these are turned by `angle` about `about`, where its
 * middle was before the change. So what the change left in place, such as its upper left corner, stays where it was
 * on the board. `box` is its own box, for a type that does not hold all of it. */
export function turnedAgain<T extends Box>(o: T, about: Place, angle: number): T;
export function turnedAgain<T extends Place>(o: T, about: Place, angle: number, box: Box): T;
export function turnedAgain<T extends Place>(o: T, about: Place, angle: number, box = o as unknown as Box): T {
  return withAngle(movedAbout(o, about, angle, box), angle);
}

/** `o`, whose own box is `box`, with its middle where a turn by `by` about `about` takes it, exactly where it was when
 * that is its middle. */
export function movedAbout<T extends Place>(o: T, about: Place, by: number, box: Box): T {
  const middle = middleOf(box);
  const to = turnedPlace(middle, about, by);
  return { ...o, x: o.x + (to.x - middle.x), y: o.y + (to.y - middle.y) };
}

/** What `change` makes of `o`, which it gets as it is before it turns, with `t` in those terms. An object
 * without a level side cannot be scaled unevenly and stay a box, so it keeps its proportions. */
export function changedInOwnTerms<T extends Box>(o: T, t: Transform, change: (o: T, t: Transform) => T): T {
  const angle = angleOf(o);
  if (!angle) return change(o, t);
  const middle = middleOf(o);
  const even = Math.sqrt(Math.abs(t.sx * t.sy));
  const [sx, sy] = isAskew(angle) ? [even, even] : isSideways(angle) ? [t.sy, t.sx] : [t.sx, t.sy];
  const to = turnedPlace({ x: middle.x * t.sx + t.tx, y: middle.y * t.sy + t.ty }, middle, -angle);
  return turnedAgain(change(upright(o), { sx, sy, tx: to.x - middle.x * sx, ty: to.y - middle.y * sy }), middle, angle);
}
