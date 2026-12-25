// Turning recognized strokes into board objects, for the pen and for Tidy up
// (shape-recognition spec, "Tidy up a selection" and "What tidy up leaves").
import type { Op } from "./board";
import { reversedTexts } from "./connectorText";
import { newId } from "./ids";
import { isPlainLine, reversedVia } from "./connectorPath";
import { headEnd, recognize, type RecognitionSettings, type Recognized } from "./recognize";
import type { newTextOn } from "./style";
import type { Arranged, BoardObject, ConnectorObject, ShapeObject, Stroke } from "./types";

/** How the text in a new shape or on a new connector is set. */
type TextOn = (type: "shape" | "connector") => ReturnType<typeof newTextOn>;

/** The object a recognized shape becomes, in a stroke's colour and width; a rectangle or
 * ellipse without fill, with a solid outline (shape-recognition spec, "Strokes become shapes"),
 * and with its text set as in any new shape. */
export function shapeObject(shape: Recognized, id: string, color: string, width: number, text: TextOn): ConnectorObject | ShapeObject {
  if (shape.type === "corners") return { ...cornerLine(shape.points, id, color, width), ...text("connector") };
  return "x1" in shape
    ? { id, type: "connector", x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2, color, width, ...(shape.type === "arrow" ? { endHead: "arrow" as const } : {}), ...text("connector") }
    : { id, type: "shape", shape: shape.type, x: shape.x, y: shape.y, w: shape.w, h: shape.h, color, width, ...text("shape") };
}

/** The groups, the opacity and the place in the drawing order of `o`, for what takes its place. */
function placeOf({ groups, opacity, groupOpacity, order }: Arranged): Arranged {
  return { ...(groups && { groups }), ...(opacity !== undefined && { opacity }), ...(groupOpacity && { groupOpacity }), ...(order !== undefined && { order }) };
}

/** A straight connector from the first of `points` through the others to the last: each corner
 * a control point at its share of the way along the line (ADR-6HRZN130). */
function cornerLine(points: [number, number][], id: string, color: string, width: number): ConnectorObject {
  const [x1, y1] = points[0];
  const [x2, y2] = points[points.length - 1];
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  let walked = 0;
  const via = points.slice(1, -1).map(([x, y], i) => {
    walked += lengths[i];
    const t = walked / total;
    return { t, dx: x - (x1 + t * (x2 - x1)), dy: y - (y1 + t * (y2 - y1)) };
  });
  return { id, type: "connector", x1, y1, x2, y2, color, width, via };
}

/** `line` as an arrow pointing at `end`: a connector with an open arrow there, keeping where
 * its ends stick. */
export function arrowFrom(line: ConnectorObject, end: "start" | "end", id: string): ConnectorObject {
  const turned = end === "start";
  const { start, end: finish, startText, endText, textAt, ...plain } = line;
  const texts = { ...(startText !== undefined && { startText }), ...(endText !== undefined && { endText }), ...(textAt !== undefined && { textAt }) };
  const rest = { ...plain, ...(turned ? reversedTexts(line) : texts) };
  const arrow: ConnectorObject = turned
    ? { ...rest, id, endHead: "arrow", x1: line.x2, y1: line.y2, x2: line.x1, y2: line.y1 }
    : { ...rest, id, endHead: "arrow" };
  if (turned && line.via) arrow.via = reversedVia(line.via);
  // An end that sticks to nothing has no property at all (exactOptionalPropertyTypes).
  const [from, to] = turned ? [finish, start] : [start, finish];
  if (from) arrow.start = from;
  if (to) arrow.end = to;
  return arrow;
}

export interface Tidied {
  /** The change, or null when nothing in the selection looks like a shape. */
  op: Op | null;
  /** The selection afterwards: the new shapes and the objects left as they were. */
  selection: string[];
}

/** Tidies up the selected objects of `objects`: strokes that look like shapes become those
 * shapes, and a head stroke at an end of a selected line, drawn or recognized, makes it an
 * arrow. `stick` binds the ends of a new line or arrow to what they are on; the text
 * of new shapes and connectors is set as `text` says. */
export function tidy(
  objects: readonly BoardObject[],
  selected: ReadonlySet<string>,
  zoom: number,
  settings: RecognitionSettings,
  stick: (line: ConnectorObject) => ConnectorObject,
  text: TextOn = () => ({}),
): Tidied {
  /** What each changed index of `objects` becomes: an object, or nothing for a head stroke. */
  const result = new Map<number, BoardObject | null>();
  /** `drawn` is the line before its ends were stuck, which is what a head was drawn at. */
  const lines: { index: number; line: ConnectorObject; drawn: ConnectorObject }[] = [];
  const heads: { index: number; stroke: Stroke }[] = [];
  objects.forEach((o, index) => {
    if (!selected.has(o.id)) return;
    if (isPlainLine(o)) lines.push({ index, line: o, drawn: o });
    if (o.type !== "stroke" || o.highlight) return;
    const shape = recognize(o.points, zoom, settings);
    // A stroke that is no shape, or a V that is a line with one corner, may be a head.
    if (!shape || (shape.type === "corners" && shape.points.length === 3)) heads.push({ index, stroke: o });
    if (!shape) return;
    const drawn = { ...shapeObject(shape, newId(), o.color, o.width, text), ...placeOf(o) };
    const made = drawn.type === "connector" ? stick(drawn) : drawn;
    result.set(index, made);
    if (drawn.type === "connector" && isPlainLine(made)) lines.push({ index, line: made, drawn });
  });
  // Each line takes at most one head, the first that fits; a stroke used as a head is no line.
  const used = new Set<number>();
  for (const { index, line, drawn } of lines.sort((a, b) => a.index - b.index)) {
    if (used.has(index)) continue;
    const head = heads.find((h) => h.index !== index && !used.has(h.index) && headEnd(h.stroke.points, drawn, zoom, settings));
    if (!head) continue;
    used.add(head.index).add(index);
    result.set(index, arrowFrom(line, headEnd(head.stroke.points, drawn, zoom, settings)!, newId()));
    result.set(head.index, null);
  }
  if (result.size === 0) return { op: null, selection: [...selected] };
  // From the top down, so that the indices below stay valid.
  const ops: Op[] = [];
  for (const index of [...result.keys()].sort((a, b) => b - a)) {
    ops.push({ kind: "remove", items: [{ object: objects[index], index }] });
    const made = result.get(index);
    if (made) ops.push({ kind: "add", items: [{ object: made, index }] });
  }
  const selection: string[] = [];
  objects.forEach((o, index) => {
    if (!selected.has(o.id)) return;
    if (!result.has(index)) selection.push(o.id);
    else if (result.get(index)) selection.push(result.get(index)!.id);
  });
  return { op: { kind: "batch", ops }, selection };
}
