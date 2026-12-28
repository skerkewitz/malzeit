// Frames (frames spec): named areas that hold objects. Which frame an object is in is the
// object's own property (ADR-6HRMMRE9), set when it is put down: the frame its middle is in. A
// frame can be in another one as well (frameTree.ts, ADR-6J0YKWCT), and is in no group. How they lie
// is in order.ts.
import { placesOf, type Change, type Op } from "./board";
import { rehomed } from "./frameOrder";
import { holders, withContents } from "./frameTree";
import { Groups } from "./groups";
import type { Measure } from "./text";
import { bounds, boundsOf, type Box } from "./transform";
import type { BoardObject, FrameObject } from "./types";

export function isFrame(o: BoardObject): o is FrameObject {
  return o.type === "frame";
}

/** The topmost frame of `objects`, in drawing order, that (x, y) is in, of those `wanted` takes. */
export function frameAt(objects: readonly BoardObject[], x: number, y: number, wanted: (f: FrameObject) => boolean = () => true): FrameObject | null {
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (isFrame(o) && contains(o, x, y) && wanted(o)) return o;
  }
  return null;
}

/** The frame that something with its middle at (x, y) goes into: the topmost there that is larger than
 * `area`, which is that of a frame and 0 for all else, and that `wanted` takes. */
export function frameAround(objects: readonly BoardObject[], x: number, y: number, area: number, wanted: (f: FrameObject) => boolean = () => true): FrameObject | null {
  return frameAt(objects, x, y, (f) => f.w * f.h > area && wanted(f));
}

/** Those of `objects`, in drawing order, that a frame does not hide at (x, y): what is behind the
 * topmost frame there cannot be seen, nor pointed at. `onTab` says where the frames' tabs are, which hide as well. */
export function uncovered(objects: readonly BoardObject[], x: number, y: number, onTab: OnTab): readonly BoardObject[] {
  for (let i = objects.length - 1; i > 0; i--) {
    const o = objects[i];
    if (isFrame(o) && (contains(o, x, y) || onTab(o, x, y))) return objects.slice(i);
  }
  return objects;
}

/** Whether (x, y) is on the tab with the title of `f`, if the board draws one. */
export type OnTab = (f: FrameObject, x: number, y: number) => boolean;

/** The ids of the frames whose titles the board does not draw: those in another frame, and those it is hidden of. */
export function untitledFrames(objects: readonly BoardObject[]): Set<string> {
  const held = holders(objects);
  return new Set(objects.filter((o) => isFrame(o) && (o.hideTitle || held.has(o.id))).map((o) => o.id));
}

/** The ids of the frames in another frame. */
export function innerFrames(objects: readonly BoardObject[]): Set<string> {
  const held = holders(objects);
  return new Set(objects.filter((o) => isFrame(o) && held.has(o.id)).map((o) => o.id));
}

function contains(box: Box, x: number, y: number): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

/** "Frame 1", or the next number after the highest one taken. */
export function nextFrameName(objects: readonly BoardObject[]): string {
  const taken = objects.map((o) => (isFrame(o) ? Number(/^Frame (\d{1,6})$/.exec(o.name)?.[1] ?? 0) : 0));
  return `Frame ${Math.max(0, ...taken) + 1}`;
}

/** `o` in the frame `id`, or in none. */
export function inFrame(o: BoardObject, id: string | undefined): BoardObject {
  const next = { ...o };
  if (id === undefined) delete next.frame;
  else next.frame = id;
  return next;
}

/** An object or a group, and the box around it. */
interface Unit {
  members: BoardObject[];
  box: Box;
}

/** The objects and groups of `objects` that `ids` are in, each once. */
function unitsOf(objects: readonly BoardObject[], ids: Iterable<string>, measure: Measure): Unit[] {
  const groups = new Groups(objects);
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const seen = new Set<string>();
  const out: Unit[] = [];
  for (const id of ids) {
    const o = byId.get(id);
    if (!o || seen.has(id)) continue;
    const members = [...groups.unit(id)].map((x) => byId.get(x)!);
    for (const m of members) seen.add(m.id);
    out.push({ members, box: boundsOf(members, measure)! });
  }
  return out;
}

const middleIn = (frame: Box, { box }: Unit) => contains(frame, box.x + box.w / 2, box.y + box.h / 2);

/** The frame `unit` is in by `held`, or undefined. */
const homeOf = (held: ReadonlyMap<string, string>, { members }: Unit) => members.map((m) => held.get(m.id)).find((id) => id !== undefined);

/** Whether `id` is `frame` or in it, at any level. */
function isWithin(held: ReadonlyMap<string, string>, id: string, frame: string): boolean {
  for (let at: string | undefined = id; at !== undefined; at = held.get(at)) if (at === frame) return true;
  return false;
}

/** The frame that `unit` belongs to where it is: the topmost its middle is in. A frame goes neither
 * into itself or what it holds, nor into one that is no larger: of two, the larger is around the other. */
export function frameFor({ members, box }: Unit, objects: readonly BoardObject[], held: ReadonlyMap<string, string>): string | undefined {
  const [first] = members;
  const area = isFrame(first) ? first.w * first.h : 0;
  return frameAround(objects, box.x + box.w / 2, box.y + box.h / 2, area, (f) => !isFrame(first) || !isWithin(held, f.id, first.id))?.id;
}

/**
 * The changes that put what a frame drawn as `frame` lies under into it: the objects, groups and
 * smaller frames whose middle is in it and that are beside it, so in the same frame or in none.
 */
export function adopted(frame: FrameObject, objects: readonly BoardObject[], measure: Measure): Change[] {
  const held = holders(objects);
  const around = frameFor({ members: [frame], box: frame }, objects, held);
  return unitsOf(objects, objects.map((o) => o.id), measure)
    .filter((u) => middleIn(frame, u) && homeOf(held, u) === around && u.members.every((m) => !isFrame(m) || m.w * m.h < frame.w * frame.h))
    .flatMap((u) => u.members.map((before) => ({ before, after: inFrame(before, frame.id) })));
}

/** What the frames `ids` hold, through all levels, once `op`, already applied to `objects`, has had
 * its effect on them. */
export function heldAfter(objects: readonly BoardObject[], ids: ReadonlySet<string>, op: Op, measure: Measure): BoardObject[] {
  const all = withContents(withChanges(objects, joins(objects, op, measure)), ids);
  return objects.filter((o) => all.has(o.id) && !ids.has(o.id));
}

function withChanges(objects: readonly BoardObject[], changes: readonly Change[]): BoardObject[] {
  const next = new Map(changes.map(({ after }) => [after.id, after] as [string, BoardObject]));
  return objects.map((o) => next.get(o.id) ?? o);
}

/** `changes` with the places in the drawing order that follow from them, for `objects`, which were
 * `before`. */
function withPlaces(objects: readonly BoardObject[], before: readonly BoardObject[], changes: readonly Change[]): Change[] {
  const out = new Map(changes.map((c) => [c.before.id, c] as [string, Change]));
  for (const { before: o, after } of rehomed(before, withChanges(objects, changes))) out.set(o.id, { before: out.get(o.id)?.before ?? o, after });
  return [...out.values()];
}

/** Takes the objects `gone` off the board. What is left of what a removed frame held goes to the frame
 * around that one, and keeps its place in the drawing order. */
export function without(objects: readonly BoardObject[], gone: ReadonlySet<string>): Op | null {
  const items = placesOf(objects, gone);
  if (!items.length) return null;
  const held = holders(objects);
  const left: Change[] = [];
  for (const before of objects) {
    let at = held.get(before.id);
    if (at === undefined || gone.has(before.id) || !gone.has(at)) continue;
    while (at !== undefined && gone.has(at)) at = held.get(at);
    // Outside every frame it goes on naming the one that is gone, which counts as none.
    if (at !== undefined) left.push({ before, after: inFrame(before, at) });
  }
  const changes = withPlaces(objects.filter((o) => !gone.has(o.id)), objects, left);
  const remove: Op = { kind: "remove", items };
  return changes.length ? { kind: "batch", ops: [{ kind: "update", items: changes }, remove] } : remove;
}

/** What deleting the objects `ids` takes away: those that are not locked, frames with all they hold,
 * through all levels. What is locked stays, a locked frame with what it holds. */
export function deletedWith(objects: readonly BoardObject[], ids: Iterable<string>, groups: Groups): Set<string> {
  return withContents(objects, groups.free(ids), (id) => !groups.locked(id));
}

/** What `op` added or changed, by id, as it was before; null for what it added. */
function changedBy(op: Op, into: Map<string, BoardObject | null> = new Map()): Map<string, BoardObject | null> {
  if (op.kind === "batch") for (const part of op.ops) changedBy(part, into);
  else if (op.kind === "add") for (const { object } of op.items) into.set(object.id, null);
  else if (op.kind === "update") for (const { before } of op.items) if (!into.has(before.id)) into.set(before.id, before);
  return into;
}

/** Whether `after` has another place, size or group than `before`. */
function moved(before: BoardObject, after: BoardObject, measure: Measure): boolean {
  if (String(before.groups) !== String(after.groups)) return true;
  const [a, b] = [bounds(before, measure), bounds(after, measure)];
  return a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h;
}

/**
 * The changes of frame, and of the place in the drawing order with it, that follow from `op`,
 * already applied to `objects`: what it added or moved belongs to the frame its middle is in now, a
 * group as a whole, and a frame that was resized takes in what it now covers beside it and lets go of
 * what it no longer does. What a moved frame holds stays in it, and what it is moved over stays out.
 */
export function joins(objects: readonly BoardObject[], op: Op, measure: Measure): Change[] {
  const frames = objects.filter(isFrame);
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const changed = changedBy(op);
  if (frames.length === 0 && ![...changed.keys()].some((id) => byId.get(id)?.frame !== undefined)) return [];
  const held = holders(objects);
  const along = new Set(frames.filter((f) => changed.has(f.id)).map((f) => f.id));
  const put = [...changed].filter(([id, before]) => byId.has(id) && (before === null || moved(before, byId.get(id)!, measure))).map(([id]) => id);
  const units = unitsOf(objects, put, measure).filter((u) => !u.members.some((m) => along.has(held.get(m.id) ?? "")));

  const next = new Map<string, string | undefined>();
  // One after the other: a frame that went into another one is in it for those that follow, so that
  // two moved at once do not go into each other.
  const settle = ({ members }: Unit, to: string | undefined) => {
    for (const m of members) {
      next.set(m.id, to);
      if (to === undefined) held.delete(m.id);
      else held.set(m.id, to);
    }
  };
  for (const u of units) settle(u, frameFor(u, objects, held));

  for (const f of frames) {
    const before = changed.get(f.id);
    if (!before || !isFrame(before) || (before.w === f.w && before.h === f.h)) continue;
    for (const u of unitsOf(objects, byId.keys(), measure)) {
      if (u.members[0].id === f.id) continue;
      const home = homeOf(held, u);
      const inside = middleIn(f, u);
      if (!(inside ? home === held.get(f.id) : home === f.id)) continue;
      const to = frameFor(u, objects, held);
      // Frames beside it that only lie on another one stay apart until somebody moves them.
      if (inside && isFrame(u.members[0]) && !(to !== undefined && isWithin(held, to, f.id))) continue;
      settle(u, to);
    }
  }

  const changes: Change[] = [];
  for (const [id, to] of next) {
    const before = byId.get(id)!;
    if (before.frame !== to) changes.push({ before, after: inFrame(before, to) });
  }
  const was = objects.flatMap((o) => (changed.has(o.id) ? (changed.get(o.id) ?? []) : o));
  return withPlaces(objects, was, changes);
}
