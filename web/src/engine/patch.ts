// Changes as patches: what travels between the browsers of a room and what the history keeps
// (design of add-collaboration, "Changes as patches, ordered by the server"). A `set` names
// only the properties that changed, so two people changing different properties of one object
// both keep their change, and the last change of one property wins.
import type { Op } from "./board";
import type { BoardObject } from "./types";

/** Property values of an object; null removes the property (such as a line end's binding). */
export type Props = Record<string, unknown>;

export type Patch =
  /** A new object; at `index` in the drawing order, or on top without one. */
  | { add: BoardObject; index?: number }
  | { remove: string }
  | { set: string; props: Props };

/** Properties a `set` never changes. */
const FIXED = new Set(["id", "type"]);

/** Where an object is and how large: one property as far as changes meeting go, so that a
 * move or resize lands whole and two moves never mix into a place neither chose
 * (shared-board spec, "Both drag the same note"). */
const GEOMETRY = ["x", "y", "w", "h", "x1", "y1", "x2", "y2", "start", "end", "size", "points"];

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The properties of `after` that differ from `before`, null for those `after` lacks. */
export function diff(before: BoardObject, after: BoardObject): Props {
  const props: Props = {};
  const a = before as unknown as Props;
  const b = after as unknown as Props;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (FIXED.has(key) || same(a[key], b[key])) continue;
    props[key] = key in b ? b[key] : null;
  }
  return props;
}

function withProps(o: BoardObject, props: Props): BoardObject {
  const next = { ...o } as unknown as Props;
  for (const [key, value] of Object.entries(props)) {
    if (FIXED.has(key)) continue;
    if (value === null) delete next[key];
    else next[key] = value;
  }
  return next as unknown as BoardObject;
}

/**
 * Applies `patches` to `objects` in place, in order, leaving out those that do not apply: a
 * `set` or `remove` of an object that is not there, an `add` of an id that is. Returns the
 * patches applied and the patches that take them back, in the order to apply those.
 */
export function applyPatches(objects: BoardObject[], patches: readonly Patch[]): { applied: Patch[]; inverse: Patch[] } {
  const applied: Patch[] = [];
  const inverse: Patch[] = [];
  for (const patch of patches) {
    if ("add" in patch) {
      if (objects.some((o) => o.id === patch.add.id)) continue;
      if (patch.index === undefined || patch.index >= objects.length) objects.push(patch.add);
      else objects.splice(Math.max(0, patch.index), 0, patch.add);
      inverse.push({ remove: patch.add.id });
    } else if ("remove" in patch) {
      const at = objects.findIndex((o) => o.id === patch.remove);
      if (at < 0) continue;
      inverse.push({ add: objects[at], index: at });
      objects.splice(at, 1);
    } else {
      const at = objects.findIndex((o) => o.id === patch.set);
      if (at < 0) continue;
      const before = objects[at] as unknown as Props;
      const back: Props = {};
      for (const key of Object.keys(patch.props)) if (!FIXED.has(key)) back[key] = key in before ? before[key] : null;
      objects[at] = withProps(objects[at], patch.props);
      inverse.push({ set: patch.set, props: back });
    }
    applied.push(patch);
  }
  return { applied, inverse: inverse.reverse() };
}

/**
 * The patches that make `op`, which a tool made on the board on screen, on `base`. An update
 * becomes a `set` of the properties the tool changed (those that differ between its before and
 * after) whose values `base` does not hold already. So a drag that started before a colleague
 * recoloured the object keeps the new colour, and a note written while a colleague moved it
 * does not move it again. When the place or size changes, the `set` holds all of the
 * object's geometry. Updates of objects that are not in `base`, and updates that change
 * nothing there, are left out.
 */
export function patchesOf(op: Op, base: readonly BoardObject[]): Patch[] {
  const work = [...base];
  const out: Patch[] = [];
  const walk = (part: Op): void => {
    switch (part.kind) {
      case "batch":
        part.ops.forEach(walk);
        return;
      case "add":
        for (const { object, index } of [...part.items].sort((a, b) => a.index - b.index)) {
          if (work.some((o) => o.id === object.id)) continue;
          const patch: Patch = index < work.length ? { add: object, index } : { add: object };
          applyPatches(work, [patch]);
          out.push(patch);
        }
        return;
      case "remove":
        for (const { object } of part.items) {
          const patch: Patch = { remove: object.id };
          if (applyPatches(work, [patch]).applied.length) out.push(patch);
        }
        return;
      case "update":
        for (const { before, after } of part.items) {
          const current = work.find((o) => o.id === after.id);
          if (!current) continue;
          // The tool's change is what differs between before and after; of that, what the
          // shared board does not hold already.
          const mine = diff(before, after);
          const props: Props = {};
          for (const [key, value] of Object.entries(diff(current, after))) if (key in mine) props[key] = value;
          if (Object.keys(props).length === 0) continue;
          if (GEOMETRY.some((key) => key in props)) {
            const a = after as unknown as Props;
            const c = current as unknown as Props;
            for (const key of GEOMETRY) {
              if (key in a) props[key] = a[key];
              else if (key in c) props[key] = null;
            }
          }
          const patch: Patch = { set: after.id, props };
          applyPatches(work, [patch]);
          out.push(patch);
        }
        return;
    }
  };
  walk(op);
  return out;
}

/** The ids of the objects `patches` add, remove or change. */
export function patchedIds(patches: readonly Patch[]): Set<string> {
  return new Set(patches.map((p) => ("add" in p ? p.add.id : "remove" in p ? p.remove : p.set)));
}
