// The board as a tree, and what moving something in that tree does to the board (hierarchy spec).
// Frames and groups hold their members; what lies in front comes first. A drop puts things into another
// frame, so they also go to a free place in it: an object belongs to the frame its middle is in (frames spec).
import type { Change, Op } from "./board";
import { keysUnder } from "./arrange";
import { keysAt } from "./frameOrder";
import { frameFor, inFrame, isFrame } from "./frames";
import { withContents } from "./frameTree";
import { Groups, MAX_GROUPS, withGroups } from "./groups";
import { definitionOf } from "./objects";
import { isUnder, keysFor, Layers } from "./order";
import type { Measure } from "./text";
import { boundsOf, transform, translation, type Box } from "./transform";
import type { BoardObject } from "./types";

export interface TreeNode {
  /** The id of the object, or of the group. */
  id: string;
  kind: "frame" | "group" | "object";
  /** The object itself, or a group's front member. */
  object: BoardObject;
  /** What a click selects. */
  ids: string[];
  /** Its text or name, or its type for one without. */
  label: string;
  locked: boolean;
  /** Front first. */
  children: TreeNode[];
}

/** Where a drop goes: into `parent`, a frame or group, or the board itself (null), directly behind its
 * child `behind`, or in front of all of them (null). Left out for a drop onto the parent: no place is asked for. */
export interface TreePlace {
  parent: string | null;
  behind?: string | null;
}

export type TreeMove = { op: Op; moved: string[] } | { refused: string };

/** The first line of the text or name of `o` as one reads it, or its type for one without. */
export function labelOf(o: BoardObject): string {
  for (const { text } of definitionOf(o).reads(o)) {
    const line = text.split("\n").map((l) => l.trim()).find((l) => l !== "");
    if (line) return line.slice(0, 200);
  }
  const { one } = definitionOf(o).name(o);
  return one[0].toUpperCase() + one.slice(1);
}

/** The groups of `o` that show, innermost first: one that holds no more than the one inside it is none. */
function shownGroups(o: BoardObject, groups: Groups): string[] {
  let size = 1;
  return (o.groups ?? []).filter((g) => {
    const larger = groups.sizeOf(g) > size;
    if (larger) size = groups.sizeOf(g);
    return larger;
  });
}

export function treeOf(objects: readonly BoardObject[]): TreeNode[] {
  const layers = new Layers(objects);
  const groups = new Groups(objects);
  const top: TreeNode[] = [];
  const frames = new Map<string, TreeNode>();
  const made = new Map<string, TreeNode>();
  // Frames first: what one holds can lie behind it in the list only with a key from outside.
  const drawn = layers.drawn().reverse();
  const nodeOf = (o: BoardObject): TreeNode => ({ id: o.id, kind: isFrame(o) ? "frame" : "object", object: o, ids: [o.id], label: labelOf(o), locked: groups.locked(o.id), children: [] });
  for (const o of drawn) if (isFrame(o)) frames.set(o.id, nodeOf(o));
  for (const o of drawn) {
    const node = frames.get(o.id) ?? nodeOf(o);
    let into = frames.get(layers.held.get(o.id) ?? "")?.children ?? top;
    for (const g of isFrame(o) ? [] : shownGroups(o, groups).reverse()) {
      let group = made.get(g);
      if (!group) {
        group = { id: g, kind: "group", object: o, ids: [], label: "Group", locked: node.locked, children: [] };
        made.set(g, group);
        into.push(group);
      }
      group.ids.push(o.id);
      into = group.children;
    }
    into.push(node);
  }
  return top;
}

const ITSELF = "It cannot go into itself";
const LOCKED = "Locked objects stay where they are";
const NO_ROOM = "There is no place for it in this frame";

export function moveInTree(objects: readonly BoardObject[], wanted: readonly string[], to: TreePlace, measure: Measure): TreeMove | null {
  const top = treeOf(objects);
  const nodes = new Map<string, { node: TreeNode; parent: TreeNode | null }>();
  const walk = (list: TreeNode[], parent: TreeNode | null) => {
    for (const node of list) {
      nodes.set(node.id, { node, parent });
      walk(node.children, node);
    }
  };
  walk(top, null);

  const picked = new Set(wanted);
  const inside = (id: string | null, own: boolean): boolean => {
    for (let at = id === null ? undefined : nodes.get(id), first = true; at; at = at.parent ? nodes.get(at.parent.id) : undefined, first = false) if ((own || !first) && picked.has(at.node.id)) return true;
    return false;
  };
  // `nodes` goes from the front to the back.
  const moved = [...nodes.values()].map(({ node }) => node).filter((n) => picked.has(n.id) && !inside(n.id, false));
  const target = to.parent === null ? null : nodes.get(to.parent)?.node;
  if (!moved.length || target === undefined || target?.kind === "object") return null;
  if (inside(to.parent, true)) return { refused: ITSELF };
  if (moved.some((n) => n.locked)) return { refused: LOCKED };
  if (target?.kind === "group" && moved.some((n) => n.kind === "frame")) return { refused: "A frame cannot be in a group" };
  if (target?.kind === "group" && target.locked) return { refused: "This group is locked" };

  const children = target ? target.children : top;
  const rest = children.filter((n) => !picked.has(n.id));
  // The child directly in front of the place, passing those that go themselves.
  let front = to.behind == null ? -1 : children.findIndex((n) => n.id === to.behind);
  while (front >= 0 && picked.has(children[front].id)) front--;
  const upper = front < 0 ? null : children[front];
  const at = upper ? rest.indexOf(upper) + 1 : 0;
  const same = moved.every((n) => children.includes(n));
  if (same && (to.behind === undefined || String([...rest.slice(0, at), ...moved, ...rest.slice(at)].map((n) => n.id)) === String(children.map((n) => n.id)))) return null;

  const layers = new Layers(objects);
  const now = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const list = () => [...now.values()];
  const put = (id: string, change: (o: BoardObject) => BoardObject) => now.set(id, change(now.get(id)!));
  let frame = target === null ? undefined : target.kind === "frame" ? target.id : layers.held.get(target.ids[0]);

  // --- where it is on the board ---
  // What goes into a group stays where it is, as when it is grouped on the board.
  const changing = target?.kind === "group" ? [] : moved.filter((n) => !children.includes(n));
  if (changing.length) {
    const by = placeIn(objects, changing, frame, layers.held, measure);
    if ("refused" in by) return by;
    if (by.x || by.y) for (const id of withContents(objects, changing.flatMap((n) => n.ids))) put(id, (o) => transform(o, translation(by.x, by.y)));
    for (const n of changing) for (const id of n.ids) put(id, (o) => inFrame(o, frame));
  }

  // --- its groups ---
  for (const n of moved) {
    if (n.kind === "frame" || nodes.get(n.id)!.parent?.id === target?.id) continue;
    const member = target?.kind === "group" ? now.get(target.ids[0])! : null;
    const around = member ? member.groups!.slice(member.groups!.indexOf(target!.id)) : [];
    for (const id of n.ids) {
      const own = now.get(id)!.groups ?? [];
      const next = [...own.slice(0, n.kind === "group" ? own.indexOf(n.id) + 1 : 0), ...around];
      if (next.length > MAX_GROUPS) return { refused: "It is in too many groups" };
      put(id, (o) => {
        const grouped = withGroups(o, next);
        const opacity = Object.fromEntries(Object.entries(member?.groupOpacity ?? {}).filter(([g]) => around.includes(g)));
        return Object.keys(opacity).length ? { ...grouped, groupOpacity: { ...grouped.groupOpacity, ...opacity } } : grouped;
      });
    }
  }

  if (target?.kind === "group" && !same) {
    // A group is in the frame its middle is in, which can be another one with the new members.
    const ids = [...target.ids, ...moved.flatMap((n) => n.ids)];
    const members = ids.map((id) => now.get(id)!);
    frame = frameFor({ members, box: boundsOf(members, measure)! }, layers.drawn(), layers.held);
    for (const id of ids) if (now.get(id)!.frame !== frame) put(id, (o) => inFrame(o, frame));
  }

  // --- its place in the drawing order ---
  const isFloor = (n: TreeNode | null) => n?.kind === "frame" && !(n.object.type === "frame" && n.object.layer);
  const above = upper;
  const below = rest[at] ?? null;
  const movedIds = new Set(moved.flatMap((n) => n.ids));
  const run = layers.drawn().filter((o) => movedIds.has(o.id)).map((o) => now.get(o.id)!);
  const give = (keys: Map<string, string>) => {
    for (const [id, order] of keys) put(id, (o) => ({ ...o, order }));
  };
  const asLayer = (ids: Iterable<string>) => {
    for (const id of ids) if (isFrame(now.get(id)!)) put(id, (o) => ({ ...o, layer: true }) as BoardObject);
  };
  const onlyFrames = moved.every((n) => n.kind === "frame");
  if (onlyFrames && (to.behind === undefined ? moved.every(isFloor) : isFloor(above) || isFloor(below) || !rest.length)) {
    // Among the frames on the floor, which stay below everything else.
    const floor = [...rest].reverse().filter(isFloor);
    const place = above && isFloor(above) ? floor.indexOf(above) : floor.length;
    for (const { id } of moved) put(id, ({ ...o }) => (delete (o as { layer?: true }).layer, o));
    if (to.behind !== undefined || floor.length) give(keysFor(run.map((o) => now.get(o.id)!), floor.map((n) => now.get(n.id)!), place));
  } else {
    const onFloor = frame !== undefined && !(now.get(frame) as { layer?: true }).layer;
    const under = (n: TreeNode | null) => !onFloor && n !== null && !isFloor(n) && isUnder(n.object);
    asLayer(movedIds);
    const lowest = (n: TreeNode, among: BoardObject[]) => among.findIndex((o) => n.ids.includes(o.id));
    if (under(above) || (isFloor(above) && !onFloor && (below === null || under(below)))) {
      const fresh = new Layers(list());
      const beside = fresh.in(fresh.of(run[0].id)).under.filter((o) => !movedIds.has(o.id));
      give(keysUnder(run.map((o) => now.get(o.id)!), beside, under(above) ? lowest(above!, beside) : beside.length));
    } else {
      // Frames on the floor that are to be in front of it have to leave the floor.
      const raised = rest.slice(0, at).filter(isFloor).reverse().map((n) => n.id);
      asLayer(raised);
      const fresh = new Layers(list());
      const going = new Set([...movedIds, ...raised]);
      const { items } = fresh.in(fresh.of(run[0].id));
      const beside = items.filter((o) => !going.has(o.id));
      // What stays in front of it, past the frames that leave the floor with it.
      const over = rest.slice(0, at).filter((n) => !isFloor(n)).at(-1);
      const high = over ? lowest(over, beside) : beside.length;
      const holds = below && (isFloor(below) ? withContents(list(), [below.id]) : new Set(below.ids));
      const low = holds ? beside.reduce((last, o, i) => (holds.has(o.id) ? i + 1 : last), 0) : above ? high : beside.length;
      const alone = !above && !below && onFloor && moved.every((n) => layers.of(n.ids[0]) === fresh.of(n.ids[0]) && !isUnder(n.object));
      // Raised with nothing below: at the bottom.
      const place = raised.length && !below ? 0 : Math.min(low, high);
      if (!alone) give(keysAt([...run, ...raised.map((id) => now.get(id)!)].map((o) => now.get(o.id)!), beside, place));
    }
  }

  const items: Change[] = objects.flatMap((before) => (now.get(before.id) === before ? [] : [{ before, after: now.get(before.id)! }]));
  return items.length ? { op: { kind: "update", items }, moved: moved.flatMap((n) => n.ids) } : null;
}

/** The space left around what is put into a frame. */
const SPACE = 20;
/** How many places along each side of a frame are tried. */
const STEPS = 40;

/** How far `nodes` go as a whole, so that each belongs to `frame` where it is then: not at all if it does
 * already, else to the nearest free place, or to one over something else if there is none. */
function placeIn(objects: readonly BoardObject[], nodes: readonly TreeNode[], frame: string | undefined, held: ReadonlyMap<string, string>, measure: Measure): { x: number; y: number } | { refused: string } {
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const units = nodes.map((n) => {
    const members = n.ids.map((id) => byId.get(id)!);
    return { members, box: boundsOf(members, measure)! };
  });
  const ids = new Set(units.flatMap((u) => u.members.map((m) => m.id)));
  const along = withContents(objects, ids);
  const others = new Layers(objects).drawn().filter((o) => !along.has(o.id));
  const fits = (x: number, y: number) => units.every(({ members, box }) => frameFor({ members, box: { ...box, x: box.x + x, y: box.y + y } }, others, held) === frame);
  if (fits(0, 0)) return { x: 0, y: 0 };
  // An end that is stuck to something stays there, so moving the line would do nothing.
  for (const { members } of units) for (const m of members) if (m.type === "connector" && [m.start, m.end].some((end) => end && !along.has(end.id))) return { refused: "A connected line stays with what it connects" };

  const all = boundsOf(objects.filter((o) => along.has(o.id)), measure)!;
  const f = frame === undefined ? null : byId.get(frame)!;
  if (f && isFrame(f) && units.some(({ members: [m] }) => isFrame(m) && m.w * m.h >= f.w * f.h)) return { refused: "This frame is not larger" };
  const area = f && boundsOf([f], measure)!;
  const beside = others.filter((o) => o.id !== frame && (frame === undefined ? !held.has(o.id) : held.get(o.id) === frame) && o.type !== "connector").map((o) => boundsOf([o], measure)!);
  const free = ({ x, y }: { x: number; y: number }) => !beside.some((b) => b.x < all.x + x + all.w + SPACE / 2 && b.x + b.w > all.x + x - SPACE / 2 && b.y < all.y + y + all.h + SPACE / 2 && b.y + b.h > all.y + y - SPACE / 2);
  const places = area ? within(area, all) : around(outermost(byId, held, units[0].members[0].id, measure), all);
  const near = places
    .map(({ x, y }) => ({ x: Math.round(x - all.x), y: Math.round(y - all.y) }))
    .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
    .filter(({ x, y }) => fits(x, y));
  return near.find(free) ?? near[0] ?? { refused: NO_ROOM };
}

/** Places for `size` inside `area`; in its middle along a side it is too large for. */
function within(area: Box, size: Box): { x: number; y: number }[] {
  const along = (from: number, room: number, need: number) => {
    const spare = room - need - 2 * SPACE;
    if (spare <= 0) return [from + (room - need) / 2];
    const n = Math.min(STEPS, Math.ceil(spare / SPACE));
    return Array.from({ length: n + 1 }, (_, i) => from + SPACE + (spare * i) / n);
  };
  const ys = along(area.y, area.h, size.h);
  return along(area.x, area.w, size.w).flatMap((x) => ys.map((y) => ({ x, y })));
}

/** Places for `size` beside `box`, on all four sides and up to a few steps away. */
function around(box: Box, size: Box): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const [dx, dy] = [SPACE * 2 + i * (size.w + SPACE), SPACE * 2 + i * (size.h + SPACE)];
    for (let j = 0; j <= 20; j++) {
      const [x, y] = [box.x + ((box.w - size.w) * j) / 20, box.y + ((box.h - size.h) * j) / 20];
      out.push({ x: box.x - dx - size.w, y }, { x: box.x + box.w + dx, y }, { x, y: box.y - dy - size.h }, { x, y: box.y + box.h + dy });
    }
  }
  return out;
}

function outermost(byId: ReadonlyMap<string, BoardObject>, held: ReadonlyMap<string, string>, id: string, measure: Measure): Box {
  for (let at = held.get(id); at !== undefined; at = held.get(at)) id = at;
  return boundsOf([byId.get(id)!], measure)!;
}
