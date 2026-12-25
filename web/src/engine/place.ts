// The position and size of a selection as numbers (inspector spec, "Position and size"): what the
// inspector's fields show, and the change a typed value makes. Moving and scaling is that of a drag
// (dragged.ts).
import type { Op } from "./board";
import { movedBy, scaledBy } from "./dragged";
import { holders, withContents } from "./frameTree";
import { Groups } from "./groups";
import { keepsRatio } from "./objects";
import type { Measure } from "./text";
import { withTextWidth } from "./textObject";
import { boundsOf, scalingAbout, type Box } from "./transform";
import type { BoardObject, FrameObject } from "./types";

export type PlaceField = "x" | "y" | "w" | "h";

/** The box around a selection, along the centre of its lines. */
export interface Place extends Box {
  /** The frame that x and y count from, with its name; null when they count from the board's origin. */
  frame: { name: string } | null;
  /** Why nothing of it can be changed: the selection is locked, or it is a connector with an end that
   * sticks; null when it can. */
  fixed: "locked" | "stuck" | null;
}

type Ids = ReadonlySet<string>;

/** The furthest from the origin, and the largest, that can be typed. */
const LIMIT = 1_000_000;
/** The smallest width and height that can be typed, in canvas units. A drag stops at a size on the screen
 * instead (MIN_SIZE), but a number gives the same size at every zoom. */
const LEAST = 1;

/** A place or size as the fields show it: in tenths. */
export const inTenths = (value: number): number => Math.round(value * 10) / 10 + 0;

/** The innermost frame that all of `selected` are in, or null. What a selected frame holds is in that
 * frame's own, so it does not count apart. */
function frameOf(objects: readonly BoardObject[], selected: readonly BoardObject[]): FrameObject | null {
  const held = holders(objects);
  if (!held.size) return null;
  const around = (id: string): string[] => {
    const out: string[] = [];
    for (let at = held.get(id); at !== undefined; at = held.get(at)) out.push(at);
    return out;
  };
  const [first, ...others] = selected.map((o) => around(o.id));
  const all = others.map((chain) => new Set(chain));
  const id = first?.find((frame) => all.every((chain) => chain.has(frame)));
  return objects.find((o): o is FrameObject => o.type === "frame" && o.id === id) ?? null;
}

const isFlat = (size: number): boolean => size < 1e-9;

/** Where the objects `ids` are, and how large; null when none is there. */
export function placeOf(objects: readonly BoardObject[], ids: Ids, measure: Measure): Place | null {
  const selected = objects.filter((o) => ids.has(o.id));
  const box = boundsOf(selected, measure);
  if (!box) return null;
  const frame = frameOf(objects, selected);
  const groups = new Groups(objects);
  const [only] = selected;
  const stuck = selected.length === 1 && only.type === "connector" && (only.start || only.end);
  return {
    x: box.x - (frame?.x ?? 0),
    y: box.y - (frame?.y ?? 0),
    w: isFlat(box.w) ? 0 : box.w,
    h: isFlat(box.h) ? 0 : box.h,
    frame: frame && { name: frame.name },
    fixed: selected.some((o) => groups.locked(o.id)) ? "locked" : stuck ? "stuck" : null,
  };
}

/** The change that gives the objects `ids` the value `typed` for `field`, or null when there is none to
 * make, as for the value the field shows already. A size becomes 1 at least. */
export function place(objects: readonly BoardObject[], ids: Ids, field: PlaceField, typed: number, measure: Measure): Op | null {
  const now = placeOf(objects, ids, measure);
  if (!now || now.fixed || !Number.isFinite(typed) || typed === inTenths(now[field])) return null;
  const to = Math.min(LIMIT, Math.max(-LIMIT, typed));
  const selected = objects.filter((o) => ids.has(o.id));
  const after = field === "x" || field === "y" ? moved(objects, ids, field, to - now[field]) : sized(selected, now, field, to, measure);
  if (!after) return null;
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  return { kind: "update", items: after.map((o) => ({ before: byId.get(o.id)!, after: o })) };
}

function moved(objects: readonly BoardObject[], ids: Ids, field: "x" | "y", by: number): BoardObject[] {
  const all = withContents(objects, ids);
  return movedBy(objects.filter((o) => all.has(o.id)), ids, field === "x" ? by : 0, field === "y" ? by : 0);
}

function sized(selected: readonly BoardObject[], now: Place, field: "w" | "h", to: number, measure: Measure): BoardObject[] | null {
  const size = now[field];
  if (size === 0) return null;
  const [only] = selected;
  // The width of a text alone is where its lines wrap, as when a side of it is dragged.
  if (field === "w" && selected.length === 1 && only.type === "text") {
    const next = withTextWidth(only, to);
    return next.w === only.w ? null : [next];
  }
  let scale = Math.max(to, LEAST) / size;
  const both = selected.some(keepsRatio);
  // The other side stops at the smallest size as well and holds the typed one there, so that the ratio stays.
  // One that is below it already does not grow.
  const other = now[field === "w" ? "h" : "w"];
  if (both && other > 0) scale = Math.max(scale, Math.min(1, LEAST / other));
  if (scale === 1) return null;
  const box = boundsOf([...selected], measure)!;
  return scaledBy(selected, scalingAbout(box.x, box.y, both || field === "w" ? scale : 1, both || field === "h" ? scale : 1), measure);
}
