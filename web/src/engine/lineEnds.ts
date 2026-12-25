// How a line ends where nothing is at its end: round, or flat (drawing-style spec, "Flat ends").
import { isOpenArc } from "./arc";
import type { BoardObject, ConnectorObject, LineEnds, ShapeObject } from "./types";

export const LINE_ENDS = [
  { value: "round", name: "Round" },
  { value: "flat", name: "Flat" },
] as const;

type Ended = ShapeObject | ConnectorObject;

/** Whether `o` is of the kinds whose ends can be flat: arcs and connectors. */
export const holdsEnds = (o: BoardObject): o is Ended => o.type === "connector" || (o.type === "shape" && o.shape === "arc");

/** Whether an end of `o` shows as round or flat: an open arc, or a connector without a head at an end. Dots are
 * round whatever the ends are. */
export function showsEnds(o: BoardObject): o is Ended {
  if (o.type === "shape") return isOpenArc(o) && o.outline !== "dotted";
  return o.type === "connector" && o.dash !== "dotted" && [o.startHead, o.endHead].some((head) => (head ?? "none") === "none");
}

export const endsOf = (o: Ended): LineEnds => o.ends ?? "round";

/** Whether the ends and the dashes of `o` are drawn flat. */
export const isFlat = (o: Ended): boolean => o.ends === "flat" && showsEnds(o);

/** `o` with the ends `ends`, if it is of a kind that has any. */
export function withEnds(o: BoardObject, ends: LineEnds): BoardObject {
  if (!holdsEnds(o) || endsOf(o) === ends || !LINE_ENDS.some((e) => e.value === ends)) return o;
  const next = { ...o };
  if (ends === "flat") next.ends = ends;
  else delete next.ends;
  return next;
}
