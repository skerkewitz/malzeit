// Where objects stand in the drawing order after they went into a frame or out of one (frames spec,
// "The drawing order in frames"). Between frames on the floor nothing changes, since they share a layer.
import type { Change } from "./board";
import { isUnder, keysBetween, keysFor, Layers, MIDDLE } from "./order";
import type { BoardObject } from "./types";

/**
 * The changes to `after`, the board `before` with other frames around its objects, that give what is
 * in another layer now its place there: out of a frame, directly in front of that frame, or where
 * it stood when it is gone; into one, in front of what is in there. Objects that `before` lacks keep
 * the place they came with.
 */
export function rehomed(before: readonly BoardObject[], after: readonly BoardObject[]): Change[] {
  const matters = (o: BoardObject) => isUnder(o) || (o.type === "frame" && o.layer === true);
  if (!before.some(matters) && !after.some(matters)) return [];
  const was = new Layers(before);
  const is = new Layers(after);
  const place = new Map(was.drawn().map((o, i) => [o.id, i] as [string, number]));
  const known = after.filter((o) => place.has(o.id) && !(o.type === "frame" && !o.layer));
  known.sort((a, b) => place.get(a.id)! - place.get(b.id)!);

  /** The frame in the layer `to` that something in the layer `from` comes out of to get there. */
  const outOf = (from: string | null, to: string | null): string | null => {
    for (let at = from; at !== null; at = was.of(at)) if (was.of(at) === to) return at;
    return null;
  };
  const runs = new Map<string, { layer: string | null; left: string | null; ids: Set<string> }>();
  for (const o of known) {
    const [from, layer] = [was.of(o.id), is.of(o.id)];
    if (from === layer && !(isUnder(o) && is.onFloor(o.id))) continue;
    const left = outOf(from, layer);
    const key = JSON.stringify([layer, left]);
    const run = runs.get(key) ?? { layer, left, ids: new Set() };
    runs.set(key, run);
    run.ids.add(o.id);
  }

  const now = new Map(after.map((o) => [o.id, o] as [string, BoardObject]));
  for (const { layer, left, ids } of runs.values()) {
    const { items } = new Layers([...now.values()]).in(layer);
    const run = [...ids].map((id) => now.get(id)!);
    const rest = items.filter((o) => !ids.has(o.id));
    const inFront = items.slice(rest.length).every((o, i) => o.id === run[i]?.id);
    if (left === null && inFront && !run.some(isUnder)) continue;
    let at = rest.length;
    if (left !== null) {
      at = rest.findIndex((o) => o.id === left) + 1;
      if (!now.has(left)) at = rest.filter((o) => (place.get(o.id) ?? Infinity) < place.get(left)!).length;
    }
    for (const [id, order] of keysAt(run, rest, at)) now.set(id, { ...now.get(id)!, order });
  }
  return after.flatMap((o) => (now.get(o.id) === o ? [] : [{ before: o, after: now.get(o.id)! }]));
}

/** `keysFor`, with keys also where there is nothing beside `run`. */
export function keysAt(run: readonly BoardObject[], rest: readonly BoardObject[], at: number): Map<string, string> {
  if (rest.length) return keysFor(run, rest, at);
  const keys = keysBetween(MIDDLE, null, run.length);
  return new Map(run.map((o, i) => [o.id, keys[i]] as [string, string]));
}
