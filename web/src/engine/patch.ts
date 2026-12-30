// Changes as patches: what travels between the browsers of a room and what the history keeps
// (design of add-collaboration, "Changes as patches, ordered by the server"). A `set` names
// only the properties that changed, so two people changing different properties of one object
// both keep their change, and the last change of one property wins.
import { ABOUT_ID, DEFAULT_ABOUT } from "./about";
import { DEFAULT_PALETTE, PALETTE_ID } from "./boardPalette";
import { DEFAULT_GRID, GRID_ID, gridEntry } from "./grid";
import type { Op } from "./board";
import type { Tick } from "./ticks";
import type { BoardEntry } from "./types";

/** Property values of an object; null removes the property (such as a line end's binding). */
export type Props = Record<string, unknown>;

export type Patch =
  /** A new object; at `index` in the drawing order, or on top without one. */
  | { add: BoardEntry; index?: number }
  | { remove: string }
  /** `tick`: the box that was ticked to give the text in `props`; it stays in this browser
   * (ticks.ts). */
  | { set: string; props: Props; tick?: Tick };

/** Properties a `set` never changes. */
const FIXED = new Set(["id", "type"]);

/** Where an object is and how large: one property as far as changes meeting go, so that a
 * move or resize lands whole and two moves never mix into a place neither chose
 * (shared-board spec, "Both drag the same note"). */
const GEOMETRY = ["x", "y", "w", "h", "angle", "x1", "y1", "x2", "y2", "start", "end", "size", "points", "corners", "smooth"];
/** What a new place brings along: the frame the object was put into with it. */
const PLACED = [...GEOMETRY, "frame"];

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The properties of `after` that differ from `before`, null for those `after` lacks. */
export function diff(before: BoardEntry, after: BoardEntry): Props {
  const props: Props = {};
  const a = before as unknown as Props;
  const b = after as unknown as Props;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (FIXED.has(key) || same(a[key], b[key])) continue;
    props[key] = key in b ? b[key] : null;
  }
  return props;
}

function withProps(o: BoardEntry, props: Props): BoardEntry {
  const next = { ...o } as unknown as Props;
  for (const [key, value] of Object.entries(props)) {
    if (FIXED.has(key)) continue;
    if (value === null) delete next[key];
    else next[key] = value;
  }
  return next as unknown as BoardEntry;
}

/** How many ids a run of an `IndexedObjects` holds at first; one that grows past twice as many
 * is cut in two. */
const RUN = 256;

/**
 * The objects of a board in drawing order, found by id without searching the board (issue
 * #36). The order is kept in short runs of ids, one after the other, and `runOf` says which run
 * an id is in. So an insert or removal moves the ids of one run and not all those behind it,
 * and replacing a full board takes no longer for each object than a small change (issue #564).
 * The server's `Board` in server/malzeit_server/rooms.py follows the same rules and keeps the order the same way.
 */
export class IndexedObjects {
  private readonly runs: string[][] = [];
  private readonly runOf = new Map<string, string[]>();
  private readonly byId = new Map<string, BoardEntry>();

  constructor(objects: readonly BoardEntry[]) {
    for (let from = 0; from < objects.length; from += RUN) {
      const run = objects.slice(from, from + RUN).map((o) => o.id);
      this.runs.push(run);
      for (const id of run) this.runOf.set(id, run);
    }
    for (const o of objects) this.byId.set(o.id, o);
  }

  get length(): number {
    return this.byId.size;
  }

  get(id: string): BoardEntry | undefined {
    return this.byId.get(id);
  }

  /** The objects in drawing order, as a new array. */
  list(): BoardEntry[] {
    return this.runs.flatMap((run) => run.map((id) => this.byId.get(id)!));
  }

  /** The object `set` would leave, or undefined when there is none to set. */
  afterSet(id: string, props: Props): BoardEntry | undefined {
    const before = this.byId.get(id);
    return before && withProps(before, props);
  }

  /** Applies one patch. Returns the patch that takes it back, or null when it does not apply:
   * a `set` or `remove` of an object that is not there, an `add` of an id that is. */
  apply(patch: Patch): Patch | null {
    if ("add" in patch) {
      const { id } = patch.add;
      if (this.byId.has(id)) return null;
      const index = Math.max(0, patch.index ?? this.length);
      if (index >= this.length) this.append(id);
      else this.insert(id, index);
      this.byId.set(id, patch.add);
      return { remove: id };
    }
    if ("remove" in patch) {
      const object = this.byId.get(patch.remove);
      if (!object) return null;
      const { run, before, at } = this.find(patch.remove);
      run.splice(at, 1);
      if (run.length === 0) this.runs.splice(this.runs.indexOf(run), 1);
      this.runOf.delete(patch.remove);
      this.byId.delete(patch.remove);
      return { add: object, index: before + at };
    }
    const before = this.byId.get(patch.set) as unknown as Props | undefined;
    if (!before) return null;
    const back: Props = {};
    for (const key of Object.keys(patch.props)) if (!FIXED.has(key)) back[key] = key in before ? before[key] : null;
    this.byId.set(patch.set, withProps(before as unknown as BoardEntry, patch.props));
    return { set: patch.set, props: back, ...(patch.tick && { tick: { ...patch.tick, checked: !patch.tick.checked } }) };
  }

  /** Where the object at `index` among the objects stands in the list, which may hold the entries of
   * the grid, the palette and the description before it. */
  listed(index: number): number {
    const others = [GRID_ID, PALETTE_ID, ABOUT_ID].filter((id) => this.byId.has(id)).map((id) => this.position(id));
    for (const at of others.sort((a, b) => a - b)) if (at <= index) index++;
    return index;
  }

  private position(id: string): number {
    const { before, at } = this.find(id);
    return before + at;
  }

  /** The run an id is in, how many ids lie before that run, and where in it the id is. */
  private find(id: string): { run: string[]; before: number; at: number } {
    const run = this.runOf.get(id)!;
    let before = 0;
    for (const other of this.runs) {
      if (other === run) break;
      before += other.length;
    }
    return { run, before, at: run.indexOf(id) };
  }

  private append(id: string): void {
    let run = this.runs.at(-1);
    if (!run || run.length >= RUN) this.runs.push((run = []));
    run.push(id);
    this.runOf.set(id, run);
  }

  /** Puts `id` at `index`, which is before the end of the order. */
  private insert(id: string, index: number): void {
    let n = 0;
    while (index > this.runs[n].length) index -= this.runs[n++].length;
    const run = this.runs[n];
    run.splice(index, 0, id);
    this.runOf.set(id, run);
    if (run.length <= 2 * RUN) return;
    const rest = run.splice(RUN);
    this.runs.splice(n + 1, 0, rest);
    for (const moved of rest) this.runOf.set(moved, rest);
  }
}

/**
 * Applies `patches` to `objects` in place, in order, leaving out those that do not apply: a
 * `set` or `remove` of an object that is not there, an `add` of an id that is. Returns the
 * patches applied and the patches that take them back, in the order to apply those.
 */
export function applyPatches(objects: BoardEntry[], patches: readonly Patch[]): { applied: Patch[]; inverse: Patch[] } {
  const board = new IndexedObjects(objects);
  const applied: Patch[] = [];
  const inverse: Patch[] = [];
  for (const patch of patches) {
    const back = board.apply(patch);
    if (!back) continue;
    applied.push(patch);
    inverse.push(back);
  }
  if (applied.length) {
    // Not splice(0, n, ...list): spreading a large board would overflow the stack.
    objects.length = 0;
    for (const o of board.list()) objects.push(o);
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
export function patchesOf(op: Op, base: readonly BoardEntry[]): Patch[] {
  const work = new IndexedObjects(base);
  const out: Patch[] = [];
  // The place an object just left: on screen, where the tool sees it, and in the list, where the
  // patch must put what comes in its stead. The two differ once objects have an order key.
  let left: { shown: number; listed: number } | null = null;
  /** Changes the entry of the grid, the palette or the description, `now` as it is where the board has none. */
  const change = (now: BoardEntry, props: Props): void => {
    if (Object.keys(props).length === 0) return;
    const patches: Patch[] = [{ set: now.id, props }];
    // Added at its default and then set: when two people do it at once, the second add does
    // not apply, but what they chose does.
    if (!work.get(now.id)) patches.unshift({ add: now });
    for (const patch of patches) work.apply(patch);
    out.push(...patches);
  };
  const walk = (part: Op): void => {
    switch (part.kind) {
      case "batch":
        part.ops.forEach(walk);
        return;
      case "add":
        for (const { object, index } of [...part.items].sort((a, b) => a.index - b.index)) {
          if (work.get(object.id)) continue;
          const at = left?.shown === index ? left.listed : work.listed(index);
          const patch: Patch = at < work.length ? { add: object, index: at } : { add: object };
          left = null;
          work.apply(patch);
          out.push(patch);
        }
        return;
      case "remove":
        for (const { object, index } of part.items) {
          const patch: Patch = { remove: object.id };
          const back = work.apply(patch);
          if (!back) continue;
          out.push(patch);
          left = "add" in back ? { shown: index, listed: back.index! } : null;
        }
        return;
      case "grid": {
        const now = work.get(GRID_ID) ?? gridEntry(DEFAULT_GRID);
        change(now, diff(now, { ...now, ...part.changes } as BoardEntry));
        return;
      }
      case "palette": {
        const now = work.get(PALETTE_ID) ?? DEFAULT_PALETTE;
        change(now, diff(now, part.to));
        return;
      }
      case "about": {
        const now = work.get(ABOUT_ID) ?? DEFAULT_ABOUT;
        change(now, diff(now, part.to));
        return;
      }
      case "update":
        for (const { before, after } of part.items) {
          const current = work.get(after.id);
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
            for (const key of PLACED) {
              if (key in a) props[key] = a[key];
              // Someone else may have made it a polygon meanwhile, which is none without its corners.
              else if (key in c && key !== "corners" && !(key === "smooth" && !("corners" in a))) props[key] = null;
            }
          }
          const patch: Patch = { set: after.id, props };
          work.apply(patch);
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
