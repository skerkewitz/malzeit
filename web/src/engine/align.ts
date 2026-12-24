// The commands that line objects up (layout spec): align and distribute. Like those of
// arrange.ts, each gives the operation that does it, or null when there is nothing to do.
import type { Change, Op } from "./board";
import { holders, withContents } from "./frameTree";
import { Groups } from "./groups";
import type { Measure } from "./text";
import { boundsOf, transform, translation, type Box } from "./transform";
import type { BoardObject } from "./types";

export type AlignCommand = "left" | "center" | "right" | "top" | "middle" | "bottom" | "across" | "down";

type Ids = ReadonlySet<string>;

/** How many objects or groups each command needs. */
export const MIN_TO_ALIGN = 2;
export const MIN_TO_DISTRIBUTE = 3;

/** The objects and groups of `ids` that can be lined up. Locked ones stay as they are, and a
 * connector stuck to something goes where that is. */
export function alignable(objects: readonly BoardObject[], groups: Groups, ids: Ids): Ids[] {
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  // What a selected frame holds goes along with it.
  const held = holders(objects);
  const own = (id: string) => {
    for (let at = held.get(id); at !== undefined; at = held.get(at)) if (ids.has(at)) return true;
    return false;
  };
  return groups.units(groups.free([...ids].filter((id) => byId.has(id) && !own(id)))).filter((unit) => {
    if (unit.size > 1) return true;
    const only = byId.get([...unit][0])!;
    return !(only.type === "connector" && (only.start || only.end));
  });
}

/** The object or group of `ids` that `id` is in, if it can be lined up with others there: the one
 * that stays in place while they come to it. */
export function fixedUnit(objects: readonly BoardObject[], ids: Ids, id: string | null): Ids | null {
  if (id === null) return null;
  const units = alignable(objects, new Groups(objects), ids);
  return (units.length >= MIN_TO_ALIGN && units.find((unit) => unit.has(id))) || null;
}

/** Lines up or distributes the objects and groups `ids`. With `fixed`, aligning leaves the one
 * that holds this id in place and brings the others to it. */
export function align(command: AlignCommand, objects: readonly BoardObject[], ids: Ids, measure: Measure, fixed: string | null = null): Op | null {
  const distribute = command === "across" || command === "down";
  const units = alignable(objects, new Groups(objects), ids).map((unit) => ({ unit, box: boundsOf(objects.filter((o) => unit.has(o.id)), measure)! }));
  if (units.length < (distribute ? MIN_TO_DISTRIBUTE : MIN_TO_ALIGN)) return null;
  const boxes = units.map((u) => u.box);
  const moves = distribute ? distributed(boxes, command === "across" ? "x" : "y") : aligned(boxes, command, units.find(({ unit }) => fixed !== null && unit.has(fixed))?.box);
  const moveOf = new Map<string, { x: number; y: number }>();
  units.forEach(({ unit }, i) => {
    // Nothing to see: keeps the rounding of a sum from making a step in the history.
    if (Math.hypot(moves[i].x, moves[i].y) < 1e-6) return;
    for (const id of withContents(objects, unit)) moveOf.set(id, moves[i]);
  });
  const items: Change[] = [];
  for (const before of objects) {
    const move = moveOf.get(before.id);
    if (move) items.push({ before, after: transform(before, translation(move.x, move.y)) });
  }
  return items.length ? { kind: "update", items } : null;
}

/** How far each box goes so that all have the same edge or middle as `fixed`, or as the box
 * around them. */
function aligned(boxes: Box[], command: Exclude<AlignCommand, "across" | "down">, fixed?: Box): { x: number; y: number }[] {
  const across = command === "left" || command === "center" || command === "right";
  const [from, size] = across ? (["x", "w"] as const) : (["y", "h"] as const);
  // The share of a box's size at which the line lies: its near edge, its middle or its far edge.
  const share = command === "left" || command === "top" ? 0 : command === "right" || command === "bottom" ? 1 : 0.5;
  const around = fixed ? [fixed] : boxes;
  const low = Math.min(...around.map((b) => b[from]));
  const high = Math.max(...around.map((b) => b[from] + b[size]));
  const line = low + share * (high - low);
  return boxes.map((b) => {
    const by = line - (b[from] + share * b[size]);
    return across ? { x: by, y: 0 } : { x: 0, y: by };
  });
}

/** How far each box goes so that the gaps between them are equal, the outermost two staying. */
function distributed(boxes: Box[], axis: "x" | "y"): { x: number; y: number }[] {
  const size = axis === "x" ? "w" : "h";
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[a][axis] + boxes[a][size] / 2 - boxes[b][axis] - boxes[b][size] / 2);
  const first = boxes[order[0]];
  const last = boxes[order[order.length - 1]];
  const taken = boxes.reduce((sum, b) => sum + b[size], 0);
  const gap = (last[axis] + last[size] - first[axis] - taken) / (boxes.length - 1);
  const moves = boxes.map(() => ({ x: 0, y: 0 }));
  let at = first[axis];
  for (const i of order) {
    moves[i][axis] = at - boxes[i][axis];
    at += boxes[i][size] + gap;
  }
  return moves;
}
