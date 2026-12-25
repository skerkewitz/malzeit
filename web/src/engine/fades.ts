// The opacity of objects and groups as a whole (object-opacity spec, ADR-6J4VT1RN): what each has, how it is
// changed, and how a list of objects is drawn so that each object and each group fades as one picture. A
// group has no object of its own, so every member carries the group's value in `groupOpacity`, by the id of
// the group; where members differ, that of the lowest one that has a value counts.
import { boxOf, corners, type Box } from "./box";
import { opacityOf, withOpacity } from "./color";
import { geometryOf, keepGeometry } from "./connectorPath";
import { drawnBox } from "./drawnBox";
import { Groups } from "./groups";
import { layoutCache } from "./layoutCache";
import type { Painter } from "./painter";
import { outlineOf } from "./shapes";
import type { Measure } from "./text";
import type { Arranged, BoardObject } from "./types";

type Ids = ReadonlySet<string>;

/** A group that fades, and how much of it shows. */
interface Level {
  group: string;
  opacity: number;
}

const ownOpacity = (o: Arranged): number => o.opacity ?? 1;

/** `value` as an object keeps it: from 0 to 1, without the noise of multiplying. */
const kept = (value: number): number => Math.round(Math.min(1, Math.max(0, value)) * 1e4) / 1e4;

/** `o` with the opacity `value` of its own, which is left out at 1. */
function withOwnOpacity(o: BoardObject, value: number): BoardObject {
  const next = { ...o };
  if (kept(value) < 1) next.opacity = kept(value);
  else delete next.opacity;
  return next;
}

/** `o` with `values` as the opacity of groups it is in, each left out at 1. */
function withGroupOpacity(o: BoardObject, values: Readonly<Record<string, number>>): BoardObject {
  const all = Object.entries({ ...o.groupOpacity, ...values }).flatMap(([g, v]) => (kept(v) < 1 ? [[g, kept(v)] as const] : []));
  const next = { ...o };
  if (all.length) next.groupOpacity = Object.fromEntries(all);
  else delete next.groupOpacity;
  return next;
}

/** The opacity of every group of `objects`, which are in drawing order; read once. */
export class Fades {
  private readonly members = new Map<string, Set<string>>();
  private readonly values = new Map<string, number>();
  private readonly nested = new Map<string, boolean>();

  constructor(objects: readonly BoardObject[]) {
    if (!objects.some((o) => o.groupOpacity)) return;
    for (const o of objects) {
      for (const g of o.groups ?? []) {
        const set = this.members.get(g);
        if (set) set.add(o.id);
        else this.members.set(g, new Set([o.id]));
        const value = o.groupOpacity?.[g];
        if (value !== undefined && !this.values.has(g)) this.values.set(g, value);
      }
    }
  }

  /** The opacity of the group `id`. */
  of(id: string): number {
    return this.values.get(id) ?? 1;
  }

  /** Whether the group `inner` is all in the group `outer`. Only two people grouping at once can make
   * groups that cross. */
  private within(inner: string, outer: string): boolean {
    const key = JSON.stringify([inner, outer]);
    let known = this.nested.get(key);
    if (known === undefined) {
      const around = this.members.get(outer)!;
      this.nested.set(key, (known = [...this.members.get(inner)!].every((id) => around.has(id))));
    }
    return known;
  }

  /** The faded groups `o` is in, the outermost first. Of groups that cross, only the outer one fades it. */
  levels(o: BoardObject): Level[] {
    const { groups } = o;
    if (!groups || !this.values.size) return [];
    const out: Level[] = [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const opacity = this.of(groups[i]);
      if (opacity < 1 && groups.slice(i + 1).every((outer) => this.within(groups[i], outer))) out.push({ group: groups[i], opacity });
    }
    return out;
  }
}

/** How much shows of the group or object `unit`. A group left with one object is none to the user, so what
 * it had counts as the object's. */
function opacityOfUnit(objects: readonly BoardObject[], groups: Groups, fades: Fades, unit: Ids): number {
  const lowest = objects.find((o) => unit.has(o.id))!;
  const ids = groups.idsOf(lowest, unit);
  return kept(fades.levels(lowest).reduce((all, { group, opacity }) => (ids.includes(group) ? all * opacity : all), unit.size === 1 ? ownOpacity(lowest) : 1));
}

/** The groups and single objects that `ids` are, without frames, which have no opacity. */
function unitsOf(objects: readonly BoardObject[], groups: Groups, ids: Ids): Ids[] {
  return groups.units(new Set(objects.flatMap((o) => (ids.has(o.id) && o.type !== "frame" ? [o.id] : []))));
}

/** The opacity of each group and single object that `ids` are; none for frames. `objects` are in drawing order. */
export function opacitiesOf(objects: readonly BoardObject[], ids: Ids): number[] {
  const groups = new Groups(objects);
  const fades = new Fades(objects);
  return unitsOf(objects, groups, ids).map((unit) => opacityOfUnit(objects, groups, fades, unit));
}

/** What gives each group and single object that `ids` are the opacity `opacity`; others are left as they are. */
export function refaded(objects: readonly BoardObject[], ids: Ids, opacity: number): (o: BoardObject) => BoardObject {
  if (!Number.isFinite(opacity)) return (o) => o;
  const groups = new Groups(objects);
  const units = new Map(unitsOf(objects, groups, ids).flatMap((unit) => [...unit].map((id) => [id, unit] as const)));
  return (o) => {
    const unit = units.get(o.id);
    if (!unit) return o;
    // Groups of the same objects are one to the user: the outermost keeps the value for all of them.
    const same = groups.idsOf(o, unit);
    const values = Object.fromEntries(same.map((g, i) => [g, unit.size > 1 && i === same.length - 1 ? opacity : 1]));
    const next = o.groupOpacity || unit.size > 1 ? withGroupOpacity(o, values) : o;
    return unit.size > 1 ? next : withOwnOpacity(next, opacity);
  };
}

/** `after`, which is `before` out of some groups, with their opacity multiplied into what is left of them:
 * the group that was directly in there, or the object itself (arranging spec, "Group and ungroup"). */
export function keepingLook(before: BoardObject, after: BoardObject, groups: Groups, fades: Fades, unit: Ids): BoardObject {
  const left = new Set(after.groups);
  let [group, own] = [1, 1];
  for (const level of fades.levels(before)) {
    if (left.has(level.group)) continue;
    if (groups.sizeOf(level.group) > 1) group *= level.opacity;
    else own *= level.opacity;
  }
  const inner = after.groups?.filter((g) => groups.sizeOf(g) < unit.size).at(-1);
  let next = after;
  if (inner !== undefined && group < 1) next = withGroupOpacity(next, { [inner]: fades.of(inner) * group });
  else own *= group;
  return own < 1 ? withOwnOpacity(next, ownOpacity(next) * own) : next;
}

// --- drawing -------------------------------------------------------------------------------

/** Objects as they show through at an opacity, kept because layouts of text are kept by object. */
const thinned = new WeakMap<BoardObject, { opacity: number; as: BoardObject }>();

/** `o` with `opacity` in its colours where that looks the same as fading it as one picture, which is slow;
 * null where parts of it would show through each other. */
function inColours(o: BoardObject, opacity: number): BoardObject | null {
  const known = thinned.get(o);
  let as = known?.opacity === opacity ? known.as : null;
  if (!as) {
    // A line, its heads and its texts fade together with their colour already (drawing-style spec, "See-through lines").
    const thin = (color: string) => withOpacity(color, opacityOf(color) * opacity);
    if (o.type === "stroke" || o.type === "connector" || o.type === "text" || (o.type === "shape" && !o.fill && !(o.text && o.textColor))) as = { ...o, color: thin(o.color) };
    else if (o.type === "shape" && o.fill && !o.text && !o.shadow && outlineOf(o) === "none") as = { ...o, fill: thin(o.fill), ...(o.gradient && { gradient: { ...o.gradient, stops: o.gradient.stops.map(([at, color]) => [at, thin(color)]) } }) };
    else return null;
    thinned.set(o, { opacity, as });
  }
  // How a connector runs is the board's, and can change while it stays the same object.
  if (o.type === "connector" && as.type === "connector") keepGeometry(as, geometryOf(o));
  return as;
}

const boxes = layoutCache<BoardObject, Box>();
const NONE: ReadonlySet<string> = new Set();

/** The box around all that is drawn of `o`, which is no frame. */
function drawnBoxOf(o: BoardObject, measure: Measure): Box {
  // What a connector's ends stick to changes how it runs.
  if (o.type === "connector") return drawnBox([o], measure, NONE)!;
  let box = boxes.get(o);
  if (!box) boxes.set(o, (box = drawnBox([o], measure, NONE)!));
  return box;
}

const meet = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

interface Item {
  o: BoardObject;
  levels: Level[];
}

/** How much shows of `item` on its own inside its groups up to `depth`. */
const throughout = ({ o, levels }: Item, depth: number): number => levels.slice(depth).reduce((all, l) => all * l.opacity, ownOpacity(o));

const isMark = (o: BoardObject): boolean => o.type === "stroke" && o.highlight === true;

/**
 * Draws `objects`, which are in drawing order, with `draw`, which can get an object with other colours than on
 * the board. Each group fades as one picture; where other objects lie between its own, each unbroken run of
 * it does. A stroke of the highlighter under which all of its picture lies is drawn after the picture, as what
 * is in a picture cannot mix with what is below that (highlighter spec, "Colours mix as ink").
 */
export function drawObjects(painter: Painter, objects: readonly BoardObject[], measure: Measure, draw: (painter: Painter, o: BoardObject) => void): void {
  if (!objects.some((o) => o.opacity !== undefined || o.groupOpacity)) {
    for (const o of objects) draw(painter, o);
    return;
  }

  function alone(p: Painter, item: Item, depth: number): void {
    const opacity = throughout(item, depth);
    if (opacity >= 1) draw(p, item.o);
    if (opacity >= 1 || opacity <= 0) return;
    const as = inColours(item.o, opacity);
    if (as) draw(p, as);
    else p.faded(opacity, drawnBoxOf(item.o, measure), (q) => draw(q, item.o));
  }

  /** Draws `items`, whose groups up to `depth` are taken care of. */
  function all(p: Painter, items: readonly Item[], depth: number): void {
    for (let i = 0; i < items.length; ) {
      const level = items[i].levels[depth];
      let end = i + 1;
      if (level) while (end < items.length && items[end].levels[depth]?.group === level.group) end++;
      if (level && end > i + 1) together(p, items.slice(i, end), level.opacity, depth);
      else alone(p, items[i], depth);
      i = end;
    }
  }

  /** Draws `run`, which is of one group, as one picture. */
  function together(p: Painter, run: readonly Item[], opacity: number, depth: number): void {
    if (opacity <= 0) return;
    const within: Item[] = [];
    const marks: Item[] = [];
    for (const item of [...run].reverse()) {
      const free = isMark(item.o) && !within.some(({ o }) => meet(drawnBoxOf(o, measure), drawnBoxOf(item.o, measure)));
      (free ? marks : within).push(item);
    }
    within.reverse();
    if (within.length === 1) alone(p, within[0], depth);
    else if (within.length) p.faded(opacity, boxOf(within.flatMap(({ o }) => corners(drawnBoxOf(o, measure)))), (q) => all(q, within, depth + 1));
    for (const mark of marks.reverse()) alone(p, mark, depth);
  }

  const fades = new Fades(objects);
  all(painter, objects.map((o) => ({ o, levels: fades.levels(o) })), 0);
}
