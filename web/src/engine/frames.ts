// Frames (frames spec): named areas that hold objects. Which frame an object is in is the
// object's own property (ADR-6HRMMRE9), set when it is put down: the frame its middle is in.
// Frames lie below everything else (order.ts), do not hold frames, and have no groups.
import type { Change, Op } from "./board";
import { Groups } from "./groups";
import type { Measure } from "./text";
import { bounds, boundsOf, type Box } from "./transform";
import type { BoardObject, FrameObject } from "./types";

export function isFrame(o: BoardObject): o is FrameObject {
  return o.type === "frame";
}

/** `ids` with everything the frames among them hold. */
export function withContents(objects: readonly BoardObject[], ids: Iterable<string>): Set<string> {
  const all = new Set(ids);
  const frames = new Set(objects.filter((o) => isFrame(o) && all.has(o.id)).map((o) => o.id));
  if (frames.size) for (const o of objects) if (o.frame !== undefined && frames.has(o.frame)) all.add(o.id);
  return all;
}

/** The topmost frame of `objects`, in drawing order, that (x, y) is in. */
export function frameAt(objects: readonly BoardObject[], x: number, y: number): FrameObject | null {
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (isFrame(o) && contains(o, x, y)) return o;
  }
  return null;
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

/** The objects and groups of `objects` that `ids` are in, each once; frames are none. */
function unitsOf(objects: readonly BoardObject[], ids: Iterable<string>, measure: Measure): Unit[] {
  const groups = new Groups(objects);
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const seen = new Set<string>();
  const out: Unit[] = [];
  for (const id of ids) {
    const o = byId.get(id);
    if (!o || isFrame(o) || seen.has(id)) continue;
    const members = [...groups.unit(id)].map((x) => byId.get(x)!);
    for (const m of members) seen.add(m.id);
    out.push({ members, box: boundsOf(members, measure)! });
  }
  return out;
}

const middleIn = (frame: Box, { box }: Unit) => contains(frame, box.x + box.w / 2, box.y + box.h / 2);

/**
 * The changes that put what a frame drawn as `frame` lies under into it: the objects and groups in
 * no other frame whose middle is in it.
 */
export function adopted(frame: FrameObject, objects: readonly BoardObject[], measure: Measure): Change[] {
  const frames = new Set(objects.filter(isFrame).map((o) => o.id));
  const units = unitsOf(objects, objects.map((o) => o.id), measure);
  return units
    .filter((u) => middleIn(frame, u) && !u.members.some((m) => m.frame !== undefined && frames.has(m.frame)))
    .flatMap((u) => u.members.map((before) => ({ before, after: inFrame(before, frame.id) })));
}

/** What the frames `ids` hold once `op`, already applied to `objects`, has had its effect on them. */
export function heldAfter(objects: readonly BoardObject[], ids: ReadonlySet<string>, op: Op, measure: Measure): BoardObject[] {
  const next = new Map(joins(objects, op, measure).map(({ after }) => [after.id, after.frame]));
  return objects.filter((o) => {
    const frame = next.has(o.id) ? next.get(o.id) : o.frame;
    return frame !== undefined && ids.has(frame);
  });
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
 * The changes of frame that follow from `op`, already applied to `objects`: what it added or
 * moved belongs to the frame its middle is in now, a group as a whole, and a frame that was
 * resized takes in what it now covers and lets go of what it no longer does. What a moved frame
 * holds stays in it, and what it is moved over stays out.
 */
export function joins(objects: readonly BoardObject[], op: Op, measure: Measure): Change[] {
  const frames = objects.filter(isFrame);
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const changed = changedBy(op);
  if (frames.length === 0 && ![...changed.keys()].some((id) => byId.get(id)?.frame !== undefined)) return [];
  const present = new Set(frames.map((f) => f.id));
  const along = new Set(frames.filter((f) => changed.has(f.id)).map((f) => f.id));
  const put = [...changed].filter(([id, before]) => byId.has(id) && (before === null || moved(before, byId.get(id)!, measure))).map(([id]) => id);
  const units = unitsOf(objects, put, measure).filter((u) => !u.members.some((m) => m.frame !== undefined && along.has(m.frame)));

  for (const f of frames) {
    const before = changed.get(f.id);
    if (!before || !isFrame(before) || (before.w === f.w && before.h === f.h)) continue;
    for (const u of unitsOf(objects, byId.keys(), measure)) {
      const mine = u.members.some((m) => m.frame === f.id);
      const loose = !u.members.some((m) => m.frame !== undefined && present.has(m.frame));
      if (middleIn(f, u) ? loose : mine) units.push(u);
    }
  }

  const out = new Map<string, Change>();
  for (const { members, box } of units) {
    const to = frameAt(frames, box.x + box.w / 2, box.y + box.h / 2)?.id;
    for (const before of members) if (before.frame !== to) out.set(before.id, { before, after: inFrame(before, to) });
  }
  return [...out.values()];
}
