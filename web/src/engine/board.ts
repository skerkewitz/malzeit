// The board's objects as an ordered list (drawing order), changed only through operations.
// Tools describe their changes as operations; the board turns them into patches (patch.ts),
// which the history keeps and a room sends to the others.
import { ABOUT_ID, aboutOf, checkedAbout, DEFAULT_ABOUT } from "./about";
import { checkedPalette, DEFAULT_PALETTE, PALETTE_ID, paletteOf } from "./boardPalette";
import { GRID_ID, gridEntry, gridOf, isObject, type Grid } from "./grid";
import { inOrder } from "./order";
import { applyPatches, patchedIds, patchesOf, type Patch } from "./patch";
import { reticked, textIn, tickAt, withTick } from "./ticks";
import type { AboutEntry, BoardEntry, BoardObject, PaletteEntry, TextPlace } from "./types";

export interface Placed {
  object: BoardObject;
  index: number;
}

export interface Change {
  before: BoardObject;
  after: BoardObject;
}

export type Op =
  | { kind: "add"; items: Placed[] }
  | { kind: "remove"; items: Placed[] }
  | { kind: "update"; items: Change[] }
  /** Changes the grid, which is on the shared board only: no gesture shows another. */
  | { kind: "grid"; changes: Partial<Grid> }
  /** Makes the palette `to`, made from the one the board has; on the shared board only, as the grid. */
  | { kind: "palette"; to: PaletteEntry }
  /** Makes the description and the tags `to`, in the same way. */
  | { kind: "about"; to: AboutEntry }
  /** Several operations as one step: applied in order, undone in reverse order. */
  | { kind: "batch"; ops: Op[] };

/** Applies `op` to `objects` in place. */
export function applyOp(objects: BoardObject[], op: Op): void {
  switch (op.kind) {
    case "add":
      // Ascending index, so each item lands where it was.
      for (const { object, index } of [...op.items].sort((a, b) => a.index - b.index)) {
        objects.splice(Math.min(index, objects.length), 0, object);
      }
      return;
    case "remove":
      // Descending index, so earlier removals do not shift later ones.
      for (const { object, index } of [...op.items].sort((a, b) => b.index - a.index)) {
        const at = objects[index]?.id === object.id ? index : objects.findIndex((o) => o.id === object.id);
        if (at >= 0) objects.splice(at, 1);
      }
      return;
    case "update":
      for (const { before, after } of op.items) {
        const at = objects.findIndex((o) => o.id === before.id);
        if (at >= 0) objects[at] = after;
      }
      return;
    case "grid":
    case "palette":
    case "about":
      return;
    case "batch":
      for (const part of op.ops) applyOp(objects, part);
      return;
  }
}

/** The ids of the objects an operation adds, removes or changes. */
export function touchedIds(op: Op, into: Set<string> = new Set()): Set<string> {
  if (op.kind === "batch") for (const inner of op.ops) touchedIds(inner, into);
  else if (op.kind === "update") for (const c of op.items) into.add(c.after.id);
  else if (op.kind === "add" || op.kind === "remove") for (const p of op.items) into.add(p.object.id);
  return into;
}

/** The objects an operation removes or changes, as they were before it, by id. */
export function beforesOf(op: Op, into: Map<string, BoardObject> = new Map()): Map<string, BoardObject> {
  const keep = (o: BoardObject) => into.has(o.id) || into.set(o.id, o);
  if (op.kind === "batch") for (const inner of op.ops) beforesOf(inner, into);
  else if (op.kind === "update") for (const c of op.items) keep(c.before);
  else if (op.kind === "remove") for (const p of op.items) keep(p.object);
  return into;
}

/** `inverse` without what would take the entry of the grid, the palette or the description off the board: undoing
 * the change that made it takes back what that change set, and not what others set since. */
const ownInverse = (inverse: Patch[]): Patch[] => inverse.filter((p) => !("remove" in p && ([GRID_ID, PALETTE_ID, ABOUT_ID].includes(p.remove))));

/** Where each object stands in `objects`, for an op that removes them. */
export function placesOf(objects: readonly BoardObject[], ids: Iterable<string>): Placed[] {
  const wanted = new Set(ids);
  const items: Placed[] = [];
  objects.forEach((object, index) => {
    if (wanted.has(object.id)) items.push({ object, index });
  });
  return items;
}

/** A recorded change that can be undone. */
export type Step = readonly Patch[];

/** What a board received from a room took away from a gesture in progress. */
export interface Received {
  /** Objects the gesture had changed on screen that are no longer on the board. */
  lost: string[];
}

/**
 * The board: the objects on screen, the shared board they come from, and the history.
 *
 * `objects` is what the canvas shows and what tools change while a drag runs. The shared
 * board is the board as everyone agrees on it plus this browser's changes still on their way;
 * outside a room it is simply the board. A recorded change goes into the shared board as
 * patches, and an object on screen that is not the very object of the shared board is one a
 * gesture is changing (design of add-collaboration, "Confirmed board and pending changes").
 *
 * Undo and redo keep patches: each step holds the patches that take it back. Undoing leaves
 * out the parts whose object is gone, and the step that redoes it is taken from the board at
 * the moment of undoing, so others' changes meanwhile stay (undo-history spec).
 */
export class Board {
  readonly objects: BoardObject[] = [];
  /** Puts what follows from the objects' relationships in place on a list of objects (such as
   * where bound ends are), returning the ids it changed; run on the shared board whenever that
   * changes, so it is the same on every board (ADR-6HRMMRE9). */
  private readonly derive: (objects: BoardObject[]) => Set<string>;

  constructor(derive: (objects: BoardObject[]) => Set<string> = () => new Set()) {
    this.derive = derive;
  }

  /** The shared board as patches build it: the list the server has too, whose places the
   * patches of removed and added objects name. What shows is `inOrder` of its objects. */
  private shared: BoardEntry[] = [];
  private readonly undoStack: Patch[][] = [];
  private readonly redoStack: Patch[][] = [];

  /** Applies a new change and records it; returns its patches, empty when it changed nothing. */
  commit(op: Op): Patch[] {
    applyOp(this.objects, op);
    return this.record(op);
  }

  /** Records a change that is already applied to `objects`, such as an eraser drag; it can be
   * undone, and it ends what could be redone. Returns its patches, empty when it changed
   * nothing on the shared board. */
  record(op: Op): Patch[] {
    const patches = patchesOf(op, this.shared);
    const ids = touchedIds(op);
    if (patches.length) {
      const { inverse } = applyPatches(this.shared, patches);
      this.undoStack.push(ownInverse(inverse));
      this.redoStack.length = 0;
      for (const id of patchedIds(patches)) ids.add(id);
      for (const id of this.follow()) ids.add(id);
    }
    this.settle(ids);
    return patches;
  }

  /** The step recorded last, for `amend`; undefined when there is none. */
  lastStep(): Step | undefined {
    return this.undoStack.at(-1);
  }

  /** Records `op` as a part of `step`, so that undoing that takes back both. Returns its patches, empty
   * when the step is no longer among those that can be undone. */
  amend(step: Step, op: Op): Patch[] {
    const own = this.undoStack.find((s) => s === step);
    const patches = own ? patchesOf(op, this.shared) : [];
    if (!own || !patches.length) return [];
    own.unshift(...ownInverse(applyPatches(this.shared, patches).inverse));
    this.settle(new Set([...patchedIds(patches), ...this.follow()]));
    return patches;
  }

  /** Ticks or unticks the box on line `line` of the text of the object `id`, of a connector the one at
   * `place`, as a change that can be undone (formatted-text spec, "Ticking a box"); returns its patches,
   * empty when there is no box. */
  tick(id: string, line: number, place: TextPlace = "text"): Patch[] {
    const text = textIn(this.sharedObject(id), place) ?? "";
    const tick = tickAt(text, line);
    if (!tick) return [];
    this.redoStack.length = 0;
    return this.take([{ set: id, props: { [place]: withTick(text, tick) }, tick: place === "text" ? tick : { ...tick, place } }], this.undoStack);
  }

  /** Takes back the last step; returns the patches that did it, empty when nothing changed. */
  undo(): Patch[] {
    return this.step(this.undoStack, this.redoStack);
  }

  /** Does the last undone step again; returns its patches, empty when nothing changed. */
  redo(): Patch[] {
    return this.step(this.redoStack, this.undoStack);
  }

  private step(from: Patch[][], to: Patch[][]): Patch[] {
    const patches = from.pop();
    return patches ? this.take(patches, to) : [];
  }

  /** Applies `patches` to the shared board and what shows of it, and keeps what takes them back in
   * `to`. */
  private take(patches: readonly Patch[], to: Patch[][]): Patch[] {
    const before = [...this.shared];
    const { applied, inverse } = applyPatches(this.shared, reticked(this.shared, patches));
    if (applied.length) to.push(ownInverse(inverse));
    this.follow();
    this.rebuild(before);
    return applied;
  }

  /** The objects of the shared board, in the order of its list. */
  private sharedList(): BoardObject[] {
    return this.shared.filter(isObject);
  }

  /** Puts what follows from the objects' relationships in place on the shared board. */
  private follow(): Set<string> {
    const objects = this.sharedList();
    const ids = this.derive(objects);
    // `derive` changes objects in their places.
    let at = 0;
    if (ids.size) this.shared = this.shared.map((entry) => (isObject(entry) ? objects[at++] : entry));
    return ids;
  }

  /** The board's grid. */
  grid(): Grid {
    return gridOf(this.shared);
  }

  /** The board's palette; the same object for as long as it does not change. */
  palette(): PaletteEntry {
    return paletteOf(this.shared);
  }

  /** What the board is about; the same object for as long as it does not change. */
  about(): AboutEntry {
    return aboutOf(this.shared);
  }

  /** What a file, the browser's storage or a new room holds of the board on screen. The description comes first, so that it
   * stands near the start of a file (ADR-6J6ERJ3R). */
  entries(): BoardEntry[] {
    const settings: BoardEntry[] = [];
    const about = checkedAbout({ ...this.about() });
    if (about && Object.keys(about).length > Object.keys(DEFAULT_ABOUT).length) settings.push(about);
    if (this.shared.some((e) => e.type === "grid")) settings.push(gridEntry(this.grid()));
    const palette = checkedPalette({ ...this.palette() });
    if (palette && Object.keys(palette).length > Object.keys(DEFAULT_PALETTE).length) settings.push(palette);
    return [...settings, ...this.objects];
  }

  /** Puts `entries` in place of everything on the board and forgets the history. */
  replace(entries: readonly BoardEntry[]): void {
    this.shared = [...entries];
    this.follow();
    this.reset();
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }

  /** Puts a shared board from the room in place, keeping what a gesture in progress changes
   * on screen: the objects it changed or added, and those it erased so far. */
  receive(shared: readonly BoardEntry[]): Received {
    const before = this.shared;
    this.shared = [...shared];
    this.follow();
    return this.rebuild(before);
  }

  /** Puts what follows from the objects' relationships in place again, as when their texts are measured
   * anew. */
  followAgain(): void {
    this.receive(this.shared);
  }

  /** Shows the shared board as it is, dropping what a gesture changed on screen only. The objects `live`
   * show in place of its own: what other work in progress, such as cropping, had changed before. */
  reset(live: readonly BoardObject[] = []): void {
    const instead = new Map(live.map((o) => [o.id, o] as [string, BoardObject]));
    this.objects.splice(0, this.objects.length, ...inOrder(this.sharedList()).map((o) => instead.get(o.id) ?? o));
  }

  /** Shows the shared board's own object `id` again, after a change on screen that came to nothing,
   * such as a field closed without a change. Another object, even an equal one, would count as work
   * in progress, which undo and changes from the room leave as it is on screen. */
  showShared(id: string): void {
    this.settle(new Set([id]));
  }

  /** The object `id` of the shared board, or null when it has none. */
  sharedObject(id: string): BoardObject | null {
    return this.sharedList().find((o) => o.id === id) ?? null;
  }

  /** The shared board, in drawing order. */
  sharedObjects(): readonly BoardObject[] {
    return inOrder(this.sharedList());
  }

  /** What a gesture in progress shows on screen in place of the shared board: objects changed
   * or added, and the ids of objects taken away. */
  live(): { objects: BoardObject[]; hidden: string[] } {
    const shared = this.sharedList();
    const byId = new Map(shared.map((o) => [o.id, o] as [string, BoardObject]));
    const shown = new Set<string>();
    const objects: BoardObject[] = [];
    for (const o of this.objects) {
      shown.add(o.id);
      if (byId.get(o.id) !== o) objects.push(o);
    }
    return { objects, hidden: shared.filter((o) => !shown.has(o.id)).map((o) => o.id) };
  }

  /** Makes the objects on screen with the ids in `ids` the shared board's objects again, after
   * a recorded change or one that came to nothing: what others changed in between shows. */
  private settle(ids: Set<string>): void {
    const shared = this.sharedList();
    const byId = new Map(shared.map((o) => [o.id, o] as [string, BoardObject]));
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const id = this.objects[i].id;
      if (!ids.has(id)) continue;
      const o = byId.get(id);
      if (o) this.objects[i] = o;
      else this.objects.splice(i, 1);
    }
    if (!shared.some((o) => o.order !== undefined || o.type === "frame")) return;
    // The change may have given objects another place; what only a gesture shows stays on top.
    const place = new Map(inOrder(shared).map((o, i) => [o.id, i] as [string, number]));
    this.objects.sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0);
  }

  /** Builds the objects on screen from the shared board, after it changed from `before`,
   * keeping the gesture's changes. */
  private rebuild(before: readonly BoardEntry[]): Received {
    const previous = new Map(before.map((o) => [o.id, o] as [string, BoardEntry]));
    const live = new Map<string, BoardObject>();
    const shown = new Set<string>();
    for (const o of this.objects) {
      shown.add(o.id);
      if (previous.get(o.id) !== o) live.set(o.id, o);
    }
    const next: BoardObject[] = [];
    for (const o of inOrder(this.sharedList())) {
      // Taken away by the gesture (an eraser drag) and not by the change.
      if (previous.has(o.id) && !shown.has(o.id)) continue;
      next.push(live.get(o.id) ?? o);
      live.delete(o.id);
    }
    const lost: string[] = [];
    for (const [id, o] of live) {
      if (previous.has(id)) lost.push(id);
      else next.push(o);
    }
    this.objects.splice(0, this.objects.length, ...next);
    return { lost };
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }
}
