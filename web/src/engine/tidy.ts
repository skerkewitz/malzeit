// Turning recognized strokes into board objects, for the pen and for Tidy up
// (shape-recognition spec, "Tidy up a selection" and "What tidy up leaves").
import type { Op } from "./board";
import { newId } from "./ids";
import { isPlainLine, reversedVia } from "./connectorPath";
import { headEnd, recognize, type RecognitionSettings, type Recognized } from "./recognize";
import type { BoardObject, ConnectorObject, ShapeObject, Stroke } from "./types";

/** The object a recognized shape becomes, in a stroke's colour and width; a rectangle or
 * ellipse without fill, with a solid outline (shape-recognition spec, "Strokes become shapes"). */
export function shapeObject(shape: Recognized, id: string, color: string, width: number): ConnectorObject | ShapeObject {
  return "x1" in shape
    ? { id, type: "connector", x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2, color, width, ...(shape.type === "arrow" ? { endHead: "arrow" as const } : {}) }
    : { id, type: "shape", shape: shape.type, x: shape.x, y: shape.y, w: shape.w, h: shape.h, color, width };
}

/** `line` as an arrow pointing at `end`: a connector with an open arrow there, keeping where
 * its ends stick. */
export function arrowFrom(line: ConnectorObject, end: "start" | "end", id: string): ConnectorObject {
  const { start, end: finish, ...rest } = line;
  const turned = end === "start";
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
 * arrow. `stick` binds the ends of a new line or arrow to what they are on. */
export function tidy(
  objects: readonly BoardObject[],
  selected: ReadonlySet<string>,
  zoom: number,
  settings: RecognitionSettings,
  stick: (line: ConnectorObject) => ConnectorObject,
): Tidied {
  /** What each changed index of `objects` becomes: an object, or nothing for a head stroke. */
  const result = new Map<number, BoardObject | null>();
  const lines: { index: number; line: ConnectorObject }[] = [];
  const heads: { index: number; stroke: Stroke }[] = [];
  objects.forEach((o, index) => {
    if (!selected.has(o.id)) return;
    if (isPlainLine(o)) lines.push({ index, line: o });
    if (o.type !== "stroke") return;
    const shape = recognize(o.points, zoom, settings);
    if (!shape) {
      heads.push({ index, stroke: o });
      return;
    }
    let made = shapeObject(shape, newId(), o.color, o.width);
    if (made.type === "connector") made = stick(made);
    result.set(index, made);
    if (isPlainLine(made)) lines.push({ index, line: made });
  });
  // Each line takes at most one head, the first that fits.
  for (const { index, line } of lines.sort((a, b) => a.index - b.index)) {
    const head = heads.find((h) => !result.has(h.index) && headEnd(h.stroke.points, line, zoom, settings));
    if (!head) continue;
    result.set(index, arrowFrom(line, headEnd(head.stroke.points, line, zoom, settings)!, newId()));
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
