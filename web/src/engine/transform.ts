// Geometry of selections: the box an object takes up, whether it lies inside a box or a
// lasso, and moving and scaling it (selection and move-and-resize specs). What differs from type
// to type is in objects/.
import { boxOf, corners, pointInLoop, type Box, type Transform } from "./box";
import { definitionOf } from "./objects";
import { isCurved } from "./polygon";
import type { Measure } from "./text";
import { angleOf, middleOf, turnedAgain } from "./turn";
import type { BoardObject } from "./types";

export { pointInLoop, type Box, type Transform } from "./box";

export function translation(dx: number, dy: number): Transform {
  return { sx: 1, sy: 1, tx: dx, ty: dy };
}

/** Scaling by (sx, sy) that keeps (ax, ay) in place. */
export function scalingAbout(ax: number, ay: number, sx: number, sy: number): Transform {
  return { sx, sy, tx: ax - ax * sx, ty: ay - ay * sy };
}

/** Points along the drawn shape of `o`, as a flat list x0, y0, x1, y1, ... */
export function outlinePoints(o: BoardObject, measure: Measure): number[] {
  return definitionOf(o).outline(o, measure);
}

/** The points of `o` that a box or a lasso has to go around. */
function wholePoints(o: BoardObject, measure: Measure): number[] {
  return definitionOf(o).whole?.(o, measure) ?? outlinePoints(o, measure);
}

/** The box `o` takes up, along the centre of its lines. */
export function bounds(o: BoardObject, measure: Measure): Box {
  return definitionOf(o).bounds(o, measure);
}

/** The box around all of the outline of `o`: `bounds`, and the curves of a polygon that run out of that. */
export function drawnBounds(o: BoardObject, measure: Measure): Box {
  const box = bounds(o, measure);
  return o.type === "shape" && isCurved(o) ? boxOf([...corners(box), ...wholePoints(o, measure)]) : box;
}

/** The box of `o` before it turns, which the ends of connectors keep their place in. */
export function ownBox(o: BoardObject, measure: Measure): Box {
  const { bounds, ownBox = bounds } = definitionOf(o);
  return ownBox(o, measure);
}

/** `after`, made of `before` by a change in its own terms, such as another text or size, with its upper left
 * corner where the change leaves it as seen in its own upright directions: a label at an angle grows along itself. */
export function keptInPlace<T extends BoardObject>(before: BoardObject, after: T, measure: Measure): T {
  const angle = angleOf(before);
  if (!angle || after === before || !("x" in after)) return after;
  const [was, now] = [ownBox(before, measure), ownBox(after, measure)];
  if (was.x === now.x && was.y === now.y && was.w === now.w && was.h === now.h) return after;
  return turnedAgain(after as T & { x: number; y: number }, middleOf(was), angle, now);
}

/** The box around several objects, or null for none. */
export function boundsOf(objects: BoardObject[], measure: Measure): Box | null {
  if (objects.length === 0) return null;
  return boxOf(objects.flatMap((o) => corners(bounds(o, measure))));
}

/** Whether every point of `o`'s outline lies inside `box`. */
export function insideBox(o: BoardObject, box: Box, measure: Measure): boolean {
  const points = wholePoints(o, measure);
  for (let i = 0; i + 1 < points.length; i += 2) {
    const x = points[i];
    const y = points[i + 1];
    if (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h) return false;
  }
  return true;
}

/** Whether every point of `o`'s outline lies inside the lasso `loop`; of a turned object the corners of the
 * upright box around it. */
export function insideLoop(o: BoardObject, loop: number[], measure: Measure): boolean {
  if (loop.length < 6) return false;
  const points = angleOf(o) ? corners(drawnBounds(o, measure)) : wholePoints(o, measure);
  for (let i = 0; i + 1 < points.length; i += 2) {
    if (!pointInLoop(points[i], points[i + 1], loop)) return false;
  }
  return true;
}

/** `o` moved and scaled by `t`. Line widths stay, and so does the size of a shape's text; a
 * text's size scales by `t.sx`, which callers keep equal to `t.sy` for objects that keep their
 * proportions. Scales are expected to be positive. */
export function transform(o: BoardObject, t: Transform): BoardObject {
  return definitionOf(o).transform(o, t);
}
