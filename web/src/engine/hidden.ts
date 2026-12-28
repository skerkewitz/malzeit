// What the frames above an object leave to be seen of it (frames spec, "Behind a frame"): a frame and its tab
// hide what lies behind them. For a point, frames.ts has `uncovered`.
import { around, type Box } from "./box";
import { isFrame, untitledFrames, type OnTab } from "./frames";
import { hits } from "./hit";
import { definitionOf } from "./objects";
import { onTitle, titleBox } from "./objects/frame";
import type { Measure } from "./text";
import { drawnBounds } from "./transform";
import type { BoardObject } from "./types";

/** Of an object that a frame covers in part, what is smaller than this, in canvas units, does not count as seen. */
const LEAST = 0.5;

/** Those of `ids` that frames hide wholly, on the board `objects`, which are in drawing order. What a frame
 * holds lies in front of it, so its own frame never hides it. */
export function hiddenByFrames(objects: readonly BoardObject[], ids: ReadonlySet<string>, measure: Measure, zoom: number): Set<string> {
  const hidden = new Set<string>();
  if (!objects.some(isFrame)) return hidden;
  const untitled = untitledFrames(objects);
  // From the top down, so that the frames passed are those above.
  const above: Box[] = [];
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    const tab = isFrame(o) && !untitled.has(o.id) ? titleBox(o, measure, zoom) : null;
    if (above.length > 0 && ids.has(o.id) && hides(above, o, tab, measure)) hidden.add(o.id);
    if (isFrame(o)) above.push(o, ...(tab ? [tab] : []));
  }
  return hidden;
}

/** `OnTab` for the board `objects` at `zoom`. */
export function tabsOf(objects: readonly BoardObject[], measure: Measure, zoom: number): OnTab {
  const untitled = untitledFrames(objects);
  return (f, x, y) => !untitled.has(f.id) && onTitle(f, x, y, measure, zoom);
}

/** Whether the frames and tabs `above` hide all of `o` and its `title`, if one is drawn. */
function hides(above: readonly Box[], o: BoardObject, title: Box | null, measure: Measure): boolean {
  const drawn = around(drawnBounds(o, measure), definitionOf(o).halfWidth(o));
  const touching = above.filter((f) => overlap(drawn, f));
  if (touching.length === 0) return false;
  const left = without(drawn, touching);
  // A frame is a white area, so whatever is left of it is seen.
  if (isFrame(o)) return left.length === 0 && !(title && without(title, above).length > 0);
  return !left.some((part) => drawnIn(o, part, measure));
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** What the boxes `covers` leave of `box`, in parts. */
function without(box: Box, covers: readonly Box[]): Box[] {
  let left = [box];
  for (const c of covers) {
    left = left.flatMap((b) => {
      if (!overlap(b, c)) return [b];
      const [right, bottom] = [b.x + b.w, b.y + b.h];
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
