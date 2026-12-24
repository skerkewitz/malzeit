// What the frames above an object leave to be seen of it (frames spec, "Behind a frame"): a frame is
// white, so it hides what lies behind it. For a point, frames.ts has `uncovered`.
import { around, type Box } from "./box";
import { innerFrames, isFrame } from "./frames";
import { hits } from "./hit";
import { definitionOf } from "./objects";
import { titleBox } from "./objects/frame";
import type { Measure } from "./text";
import type { BoardObject } from "./types";

/** Of an object that a frame covers in part, what is smaller than this, in canvas units, does not count as seen. */
const LEAST = 0.5;

/** Whether frames hide all of `o`, one of `objects`, which are in drawing order. What a frame holds
 * lies in front of it, so its own frame never does. */
export function hiddenByFrames(objects: readonly BoardObject[], o: BoardObject, measure: Measure, zoom: number): boolean {
  const above = objects.slice(objects.indexOf(o) + 1).filter(isFrame);
  if (above.length === 0) return false;
  const definition = definitionOf(o);
  const drawn = around(definition.bounds(o, measure), definition.halfWidth(o));
  const left = without(drawn, above);
  if (left.length === 1 && left[0] === drawn) return false;
  if (isFrame(o) && !innerFrames(objects).has(o.id) && without(titleBox(o, measure, zoom), above).length > 0) return false;
  return !left.some((part) => drawnIn(o, part, measure));
}

/** What the boxes `covers` leave of `box`, in parts; `box` itself when none of them touches it. */
function without(box: Box, covers: readonly Box[]): Box[] {
  let left = [box];
  for (const c of covers) {
    left = left.flatMap((b) => {
      const [right, bottom] = [b.x + b.w, b.y + b.h];
      if (c.x >= right || c.x + c.w <= b.x || c.y >= bottom || c.y + c.h <= b.y) return [b];
      const [x1, y1, x2, y2] = [Math.max(b.x, c.x), Math.max(b.y, c.y), Math.min(right, c.x + c.w), Math.min(bottom, c.y + c.h)];
      const parts: Box[] = [];
      if (y1 > b.y) parts.push({ ...b, h: y1 - b.y });
      if (y2 < bottom) parts.push({ ...b, y: y2, h: bottom - y2 });
      if (x1 > b.x) parts.push({ x: b.x, y: y1, w: x1 - b.x, h: y2 - y1 });
      if (x2 < right) parts.push({ x: x2, y: y1, w: right - x2, h: y2 - y1 });
      return parts;
    });
  }
  return left;
}

/** Whether something of `o` is drawn in `part`, as a click would hit it: halves `part` as long as
 * its middle misses `o` but another place in it can still be on it. */
function drawnIn(o: BoardObject, part: Box, measure: Measure): boolean {
  const { x, y, w, h } = part;
  const [px, py] = [x + w / 2, y + h / 2];
  if (hits(o, px, py, 0, measure)) return true;
  if (Math.max(w, h) <= LEAST || !hits(o, px, py, Math.hypot(w, h) / 2, measure)) return false;
  const halves = w > h ? [{ ...part, w: w / 2 }, { ...part, x: px, w: w / 2 }] : [{ ...part, h: h / 2 }, { ...part, y: py, h: h / 2 }];
  return halves.some((half) => drawnIn(o, half, measure));
}
