// Whether a point touches an object: distance to its drawn line, or inside a filled shape, a
// text's box, a note, a Mermaid diagram or an image. How far it is, each type says (objects/).
import { pointInLoop } from "./box";
import { definitionOf } from "./objects";
import { wholePolygon } from "./shapes";
import type { Measure } from "./text";
import { ownPlace } from "./turn";
import type { BoardObject, ShapeObject } from "./types";

/** Whether (px, py) lies inside the outline of `o`, filled or not; inside the whole ellipse of an arc, where its text is. */
export function insideShape(o: ShapeObject, px: number, py: number): boolean {
  const { x, y } = ownPlace({ x: px, y: py }, o);
  return pointInLoop(x, y, wholePolygon(o));
}

/** Whether (px, py) touches `o` with `reach` canvas units of tolerance beyond its line. */
export function hits(o: BoardObject, px: number, py: number, reach: number, measure: Measure): boolean {
  const definition = definitionOf(o);
  return definition.distance(o, px, py, measure) <= definition.halfWidth(o) + reach;
}
