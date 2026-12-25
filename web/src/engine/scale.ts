// Scaling a selection as a picture (move-and-resize spec, "What scaling changes"; ADR-6J4X1K7F): boxes and points change
// as in resizing, and with them the lengths that resizing leaves (objects/lengths.ts). Alt at a corner handle and
// Scale… in More both go through here.
import type { Op } from "./board";
import { heldOutside } from "./connectors";
import { withContents } from "./frameTree";
import { Groups } from "./groups";
import { definitionOf } from "./objects";
import type { Length } from "./objects/lengths";
import { pivotOf } from "./rotate";
import { grown } from "./shapes";
import type { Measure } from "./text";
import { boundsOf, keptInPlace, scalingAbout, transform } from "./transform";
import type { BoardObject } from "./types";

/** The least and the most that can be typed, as factors. */
export const MIN_SCALE = 0.01;
export const MAX_SCALE = 100;
/** What a selection that is larger does not get smaller than by a typed factor, in canvas units. */
const LEAST = 1;

/** The lengths of `o` `by` times as large, by their property; undefined for one that is then left out. */
function lengthsTimes(o: BoardObject, by: number): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, { times, usual }] of Object.entries(definitionOf(o).lengths) as [string, Length<unknown>][]) {
    const value = (o as unknown as Record<string, unknown>)[key] ?? usual?.();
    if (value === undefined) continue;
    const next = times(value, by, o);
    out[key] = next === usual?.() ? undefined : next;
  }
  return out;
}

function scaledObject(o: BoardObject, about: { x: number; y: number }, by: number, measure: Measure): BoardObject {
  const placed = transform(o, scalingAbout(about.x, about.y, by, by));
  const next = { ...placed } as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(lengthsTimes(o, by))) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  // A text that stopped at its limit is smaller than its place.
  const after = keptInPlace(placed, next as unknown as BoardObject, measure);
  return after.type === "shape" ? grown(after, measure) : after;
}

/** What is scaled with the objects `ids`: they and what the frames among them hold, without what is locked. */
export function scaledWith(objects: readonly BoardObject[], ids: Iterable<string>): BoardObject[] {
  const groups = new Groups(objects);
  const all = withContents(objects, groups.free(new Set(ids)), (id) => !groups.locked(id));
  return objects.filter((o) => all.has(o.id));
}

/** `originals`, `by` times as large about `about`. An end of a connector that sticks to something else stays there. */
export function scaled(originals: readonly BoardObject[], about: { x: number; y: number }, by: number, measure: Measure): BoardObject[] {
  if (by === 1) return [...originals];
  const ids = new Set(originals.map((o) => o.id));
  return originals.map((o) => heldOutside(o, scaledObject(o, about, by, measure), ids));
}

/** Whether scaling `o` changes more of it than resizing it in proportion does. */
export function scalesMore(o: BoardObject): boolean {
  const resized = transform(o, scalingAbout(0, 0, 2, 2)) as unknown as Record<string, unknown>;
  return Object.entries(lengthsTimes(o, 2)).some(([key, value]) => JSON.stringify(value) !== JSON.stringify(resized[key]));
}

/** The change that makes the objects `ids` `by` times as large about their middle, or null when there is none to make. */
export function scale(objects: readonly BoardObject[], ids: ReadonlySet<string>, by: number, measure: Measure): Op | null {
  const free = new Groups(objects).free(ids);
  const selected = objects.filter((o) => free.has(o.id));
  const box = boundsOf(selected, measure);
  if (!box || !Number.isFinite(by)) return null;
  const size = Math.max(box.w, box.h);
  const least = size > 0 ? Math.min(1, LEAST / size) : MIN_SCALE;
  const factor = Math.min(MAX_SCALE, Math.max(MIN_SCALE, least, by));
  if (factor === 1) return null;
  const before = scaledWith(objects, free);
  const after = scaled(before, pivotOf(selected, measure), factor, measure);
  return { kind: "update", items: before.map((o, i) => ({ before: o, after: after[i] })) };
}
