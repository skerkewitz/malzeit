// Where the result of a conversion goes: a flowchart beside its shapes, and shapes beside their diagram
// (shapes-to-mermaid and flowchart-conversion specs).
import type { Box } from "./box";

/** The room between a diagram and its shapes, in canvas units. */
const GAP = 60;

/** Where what `box` was converted into, w by h, goes beside `box`: to the right, or below, to the left or above where that is
 * free of the boxes `others`; to the right when no side is. */
export function besideOf(box: Box, w: number, h: number, others: readonly Box[]): Box {
  const middle = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2 };
  const right = { x: box.x + box.w + GAP, y: middle.y, w, h };
  const places = [right, { x: middle.x, y: box.y + box.h + GAP, w, h }, { x: box.x - GAP - w, y: middle.y, w, h }, { x: middle.x, y: box.y - GAP - h, w, h }];
  // What lies over the box, such as a frame around them, is no hindrance.
  const taken = others.filter((o) => !overlap(o, box));
  return places.find((place) => !taken.some((o) => overlap(o, place))) ?? right;
}

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
