// The commands that arrange objects (arranging spec): group, order and lock. Like those of
// commands.ts, each gives the operation that does it, or null when there is nothing to do.
import type { Change, Op } from "./board";
import { isFrame, without } from "./frames";
import { keysAt } from "./frameOrder";
import { withContents } from "./frameTree";
import { Groups, MAX_GROUPS, withGroups } from "./groups";
import { newId } from "./ids";
import { Fades, keepingLook } from "./fades";
import { FLOOR, keysBetween, Layers } from "./order";
import type { Measure } from "./text";
import { boundsOf, type Box } from "./transform";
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
  if (command === "ungroup") return others.size ? ungroup(objects, groups, others) : without(objects, free);
  return reorder(command, objects, free, measure);
}

/** What to say after "group" on the objects `ids`, when frames among them were passed over (arranging
 * spec, "Frames are not grouped"); null when there is nothing to say. `grouped`: whether a group was made. */
export function framesLeftOut(objects: readonly BoardObject[], ids: Ids, grouped: boolean): string | null {
  const groups = new Groups(objects);
  const free = objects.filter((o) => ids.has(o.id) && !groups.locked(o.id));
  const frames = free.filter(isFrame).length;
  if (!frames) return null;
  if (grouped) return `Frames cannot be grouped, so the ${frames === 1 ? "frame was" : "frames were"} left out.`;
  const others = groups.units(new Set(free.filter((o) => !isFrame(o)).map((o) => o.id)));
  // With two others it was something else that kept them from being a group.
  return others.length < 2 ? "Frames cannot be grouped, so nothing was grouped." : null;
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
  const fades = new Fades(objects);
  return update(objects, (o) => {
    const unit = units.find((u) => u.has(o.id));
    return unit ? keepingLook(o, withGroups(o, groups.ungrouped(o, unit)), groups, fades, unit) : o;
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

type OrderCommand = "front" | "forward" | "backward" | "back";

/**
 * Moves the objects `ids` in the drawing order, keeping their order among themselves. To the
 * front or back means past everything in the same layer (order.ts); a step goes past the next object
 * that overlaps one of them, since past any other nothing would change on screen. A frame goes with
 * all it holds and becomes a layer, so that it stands in the order as one thing from then on.
 */
function reorder(command: OrderCommand, objects: readonly BoardObject[], ids: Ids, measure: Measure): Op | null {
  const layers = new Layers(objects);
  const within = (id: string) => {
    for (let at = layers.held.get(id); at !== undefined; at = layers.held.get(at)) if (ids.has(at)) return true;
    return false;
  };
  const runs = new Map<string, Set<string>>();
  for (const { id } of objects) {
    // What is in a frame that goes too goes along with that.
    if (!ids.has(id) || within(id)) continue;
    const key = JSON.stringify([layers.of(id), layers.onFloor(id)]);
    runs.set(key, (runs.get(key) ?? new Set()).add(id));
  }
  const now = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  for (const run of runs.values()) for (const o of passed(command, [...now.values()], run, measure)) now.set(o.id, o);
  return update(objects, (o) => now.get(o.id)!);
}

/** The objects that change when those of `run` go past others, all in the same layer, and all in frames
 * on its floor or none of them. */
function passed(command: OrderCommand, objects: readonly BoardObject[], run: Ids, measure: Measure): BoardObject[] {
  const up = command === "front" || command === "forward";
  const layers = new Layers(objects);
  const [first] = run;
  const { under, floor, items } = layers.in(layers.of(first));
  const contents = new Map([...run].map((id) => [id, withContents(objects, [id])] as [string, Set<string>]));
  const along = new Set([...contents.values()].flatMap((all) => [...all]));
  const boxOf = (o: BoardObject) => {
    const all = isFrame(o) ? (contents.get(o.id) ?? withContents(objects, [o.id])) : new Set([o.id]);
    return boundsOf(objects.filter((x) => all.has(x.id)), measure)!;
  };
  const others = (list: BoardObject[]) => list.filter((o) => !along.has(o.id));
  const rest = { under: others(under), floor: others(floor), items: others(items) };
  const boxes = new Map([...rest.under, ...rest.floor, ...rest.items, ...objects.filter((o) => run.has(o.id))].map((o) => [o.id, boxOf(o)] as [string, Box]));

  // Nobody sees whether something is behind the frames it does not touch, so it stays before them.
  const touches = [...rest.under, ...rest.floor].some((o) => [...run].some((id) => overlap(boxes.get(o.id)!, boxes.get(id)!)));
  const behind = touches && (up || !layers.onFloor(first));
  // Down from where the highest of what it holds is, for a frame on the floor.
  const highest = new Map<string, string>();
  if (!up) for (const o of floor) if (run.has(o.id)) highest.set(items.filter((x) => contents.get(o.id)!.has(x.id)).at(-1)?.id ?? o.id, o.id);
  const goes = [...under, ...floor, ...items].flatMap((o) => {
    const id = highest.get(o.id) ?? (run.has(o.id) && ![...highest.values()].includes(o.id) ? o.id : null);
    if (id !== null) return [id];
    return along.has(o.id) || (!behind && !rest.items.includes(o)) ? [] : [o.id];
  });

  // Going down is going up in the list turned round.
  if (!up) goes.reverse();
  let past = -1;
  if (command === "front" || command === "back") goes.forEach((id, i) => (past = run.has(id) ? past : i));
  else {
    const below: Box[] = [];
    past = goes.findIndex((id) => {
      const box = boxes.get(id)!;
      if (!run.has(id)) return below.some((b) => overlap(b, box));
      below.push(box);
      return false;
    });
  }
  const moving = goes.slice(0, Math.max(0, past)).filter((id) => run.has(id));
  if (moving.length === 0) return [];
  if (!up) moving.reverse();
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const target = byId.get(goes[past])!;
  // Those that stay, being past it already, are neighbours like the others.
  const gone = new Set(moving.flatMap((id) => [...contents.get(id)!]));
  const left = { under: under.filter((o) => !gone.has(o.id)), items: items.filter((o) => !gone.has(o.id)) };
  // The frames on the floor are passed together: nothing else lies between them.
  const place = (list: BoardObject[]) => (rest.floor.includes(target) ? (up ? 0 : list.length) : list.indexOf(target) + (up ? 1 : 0));
  const toUnder = rest.under.includes(target) || (!up && rest.floor.includes(target));
  const moved = moving.map((id) => byId.get(id)!);
  const keys = toUnder ? keysUnder(moved, left.under, place(left.under)) : keysAt(moved, left.items, place(left.items));
  const after = objects.map((o) => {
    const order = keys.get(o.id);
    if (order === undefined) return o;
    return isFrame(o) && gone.has(o.id) && run.has(o.id) ? { ...o, order, layer: true as const } : { ...o, order };
  });
  const same = String(new Layers(after).drawn().map((o) => o.id)) === String(layers.drawn().map((o) => o.id));
  return same ? [] : after.filter((o, i) => o !== objects[i]);
}

/** The keys that put `run` behind the frames of its layer, at `at` among the objects `under` there. */
export function keysUnder(run: readonly BoardObject[], under: readonly BoardObject[], at: number): Map<string, string> {
  const low = under[at - 1]?.order ?? null;
  const high = under[at]?.order ?? FLOOR;
  // Two at once can have the same key: then all of them get new ones.
  const list = low !== null && low >= high ? [...under.slice(0, at), ...run, ...under.slice(at)] : run;
  const keys = list === run ? keysBetween(low, high, run.length) : keysBetween(null, FLOOR, list.length);
  return new Map(list.map((o, i) => [o.id, keys[i]] as [string, string]));
}

function overlap(a: Box, b: Box): boolean {
  return a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
}
