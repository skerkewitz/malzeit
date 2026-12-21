// The commands that arrange objects (arranging spec): group, order and lock. Like those of
// commands.ts, each gives the operation that does it, or null when there is nothing to do.
import { placesOf, type Change, type Op } from "./board";
import { isFrame } from "./frames";
import { Groups, MAX_GROUPS, withGroups } from "./groups";
import { newId } from "./ids";
import { keysFor } from "./order";
import type { Measure } from "./text";
import { bounds, type Box } from "./transform";
import type { BoardObject } from "./types";

export type ArrangeCommand = "group" | "ungroup" | "front" | "forward" | "backward" | "back" | "lock" | "unlock";

type Ids = ReadonlySet<string>;

export function arrange(command: ArrangeCommand, objects: readonly BoardObject[], ids: Ids, measure: Measure): Op | null {
  const groups = new Groups(objects);
  const present = new Set(objects.filter((o) => ids.has(o.id)).map((o) => o.id));
  if (command === "lock" || command === "unlock") return setLocked(objects, groups, present, command === "lock");
  const free = groups.free(present);
  if (free.size === 0) return null;
  const frames = objects.filter((o) => isFrame(o) && free.has(o.id));
  const others = new Set([...free].filter((id) => !frames.some((f) => f.id === id)));
  if (command === "group") return group(objects, groups, others);
  // Frames alone go and leave what they hold (frames spec); with others, those are taken apart.
  if (command === "ungroup") return others.size ? ungroup(objects, groups, others) : { kind: "remove", items: placesOf(objects, free) };
  // Frames lie below all others, so each kind has an order of its own.
  const ops = [
    reorder(command, objects.filter(isFrame), free, measure),
    reorder(command, objects.filter((o) => !isFrame(o)), others, measure),
  ].filter((op) => op !== null);
  return ops.length > 1 ? { kind: "batch", ops } : (ops[0] ?? null);
}

function update(objects: readonly BoardObject[], change: (o: BoardObject) => BoardObject): Op | null {
  const items: Change[] = [];
  for (const before of objects) {
    const after = change(before);
    if (after !== before) items.push({ before, after });
  }
  return items.length ? { kind: "update", items } : null;
}

function group(objects: readonly BoardObject[], groups: Groups, ids: Ids): Op | null {
  const units = groups.units(ids);
  if (units.length < 2) return null;
  const context = groups.context(ids);
  const members = new Set(units.flatMap((u) => [...u]));
  if (objects.some((o) => members.has(o.id) && (o.groups?.length ?? 0) >= MAX_GROUPS)) return null;
  const id = newId();
  return update(objects, (o) => (members.has(o.id) ? withGroups(o, groups.grouped(o, id, context)) : o));
}

function ungroup(objects: readonly BoardObject[], groups: Groups, ids: Ids): Op | null {
  const units = groups.units(ids).filter((u) => u.size > 1);
  return update(objects, (o) => {
    const unit = units.find((u) => u.has(o.id));
    return unit ? withGroups(o, groups.ungrouped(o, unit)) : o;
  });
}

/** Locks or unlocks the objects `ids`, each with the whole group it is in. */
function setLocked(objects: readonly BoardObject[], groups: Groups, ids: Ids, locked: boolean): Op | null {
  const all = new Set([...ids].flatMap((id) => [...groups.unit(id)]));
  return update(objects, (o) => {
    if (!all.has(o.id) || (o.locked ?? false) === locked) return o;
    const next = { ...o };
    if (locked) next.locked = true;
    else delete next.locked;
    return next;
  });
}

/**
 * Moves the objects `ids` in the drawing order, keeping their order among themselves. To the
 * front or back means past everything; a step goes past the next object that overlaps one of
 * them, since past any other nothing would change on screen.
 */
function reorder(command: "front" | "forward" | "backward" | "back", objects: readonly BoardObject[], ids: Ids, measure: Measure): Op | null {
  const up = command === "front" || command === "forward";
  // Going down is going up in the list turned round.
  const list = up ? [...objects] : [...objects].reverse();
  let passed = -1;
  if (command === "front" || command === "back") list.forEach((o, i) => (passed = ids.has(o.id) ? passed : i));
  else {
    const below: Box[] = [];
    passed = list.findIndex((o) => {
      const box = bounds(o, measure);
      if (!ids.has(o.id)) return below.some((b) => overlap(b, box));
      below.push(box);
      return false;
    });
  }
  const run = list.slice(0, Math.max(0, passed)).filter((o) => ids.has(o.id));
  if (run.length === 0) return null;
  const moving = new Set(run.map((o) => o.id));
  if (!up) run.reverse();
  const rest = objects.filter((o) => !moving.has(o.id));
  const at = rest.findIndex((o) => o.id === list[passed].id) + (up ? 1 : 0);
  const keys = keysFor(run, rest, at);
  return update(objects, (o) => (keys.has(o.id) ? { ...o, order: keys.get(o.id)! } : o));
}

function overlap(a: Box, b: Box): boolean {
  return a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
}
