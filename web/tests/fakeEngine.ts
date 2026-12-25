// The engine as far as a room needs it, around the real board: what the tests of rooms put in
// the place of the canvas engine, which needs a browser. Changes go through the real Board, so
// patches, history and the board on screen are the real ones. The gestures follow the engine
// and its tools; each method names the code it stands for.
import { Board, type Change, type Op, type Placed } from "../src/engine/board";
import type { BoardPicture, Other, Progress, Shown } from "../src/engine";
import type { TrailPiece } from "../src/engine/laser";
import type { Patch } from "../src/engine/patch";
import type { BoardEntry, BoardObject, TextPlace } from "../src/engine/types";

type Gesture = { kind: "move"; originals: BoardObject[] } | { kind: "erase"; removed: Placed[]; original: Map<string, number> };

export class FakeEngine {
  readonly board = new Board();
  others: Other[] = [];
  shown: unknown = null;
  private gesture: Gesture | null = null;
  private readonly changeListeners: ((p: Patch[]) => void)[] = [];
  onChange(l: (p: Patch[]) => void) {
    this.changeListeners.push(l);
    return () => {
      const at = this.changeListeners.indexOf(l);
      if (at >= 0) this.changeListeners.splice(at, 1);
    };
  }
  /** What finishing an open text or note does (engine.ts, `finishWriting`); nothing by default. */
  writing: () => void = () => {};
  finishWriting() {
    const finish = this.writing;
    this.writing = () => {};
    finish();
  }
  onUserView() {
    return () => {};
  }
  onNothingToEnd() {
    return () => {};
  }
  load(objects: BoardObject[]) {
    this.gesture = null;
    this.board.replace(objects);
  }
  /** The object open for writing (engine.ts, `writingObject`). */
  writingId: string | null = null;
  writingObject() {
    return this.writingId;
  }
  /** Who changed which object, as the last board from the room said. */
  changedBy: ReadonlyMap<string, string> = new Map();
  /** How many boards from the room changed something (engine.ts, `onBoardChange`). */
  boardChanges = 0;
  /** A board from the room (engine.ts, `receive`): a drag whose object someone deleted ends. */
  receive(objects: BoardObject[], changedBy: ReadonlyMap<string, string> = new Map(), changed = true) {
    this.changedBy = changedBy;
    if (changed) this.boardChanges++;
    const { lost } = this.board.receive(objects);
    if (lost.length && this.gesture) this.cancel();
    if (lost.length) this.settle();
  }
  progress(): Progress {
    return { objects: [], hidden: [] };
  }
  pointerPosition() {
    return null;
  }
  visibleArea() {
    return { x: 0, y: 0, w: 100, h: 100 };
  }
  showArea(area: unknown) {
    this.shown = area;
  }
  setOthers(others: Other[]) {
    this.others = others;
  }
  /** The ids of the selected objects (engine.ts, `getSelection`). */
  selected: string[] = [];
  getSelection() {
    return this.selected;
  }
  /** The laser trails (engine.ts, `takeTrails` and `receiveTrails`): the user's not sent yet, the others', and the colour. */
  trails: TrailPiece[] = [];
  readonly theirTrails: { id: string; pieces: unknown }[] = [];
  laserColor: string | null = null;
  takeTrails() {
    return this.trails.splice(0);
  }
  receiveTrails(id: string, pieces: unknown) {
    this.theirTrails.push({ id, pieces });
  }
  setLaserColor(color: string | null) {
    this.laserColor = color;
  }
  /** What was asked of `pictureOf`, and what it gives. */
  readonly pictured: { ids: string[]; shown: Shown }[] = [];
  picture: () => Promise<BoardPicture | null> = async () => ({ png: new Uint8Array([1, 2, 3]), area: { x: 0, y: 0, w: 10, h: 10 }, missing: 0 });
  pictureOf(entries: readonly BoardEntry[], shown: Shown) {
    this.pictured.push({ ids: entries.map((e) => e.id), shown });
    return this.picture();
  }
  /** The user makes a change, as a tool would. */
  make(op: Op) {
    this.changed(this.board.commit(op));
  }
  move(id: string, props: Record<string, unknown>) {
    const before = this.board.objects.find((o) => o.id === id)!;
    this.make({ kind: "update", items: [{ before, after: { ...before, ...props } as BoardObject }] });
  }
  /** The user ticks the box on line `line` of the text of `id` (engine.ts, `tick`). */
  tick(id: string, line: number, place?: TextPlace) {
    if (this.gesture) return;
    this.changed(this.board.tick(id, line, place));
  }
  /** Undo and redo (engine.ts): not while a drag runs. */
  undo() {
    if (this.gesture) return;
    this.changed(this.board.undo());
  }
  redo() {
    if (this.gesture) return;
    this.changed(this.board.redo());
  }
  /** The user starts to drag: `moved` shows in the place of the objects with the same ids, on
   * screen only (select.ts, `put`). `drop` makes it a change. */
  drag(moved: BoardObject[]) {
    const byId = new Map(moved.map((o) => [o.id, o] as [string, BoardObject]));
    const all = this.board.objects;
    this.gesture = { kind: "move", originals: all.filter((o) => byId.has(o.id)) };
    for (let i = 0; i < all.length; i++) all[i] = byId.get(all[i].id) ?? all[i];
  }
  /** The eraser passes over the objects `ids` during a drag: they leave the screen (eraser.ts,
   * `eraseAt`). `drop` makes it a change. */
  erase(ids: string[]) {
    const all = this.board.objects;
    if (this.gesture?.kind !== "erase") {
      this.gesture = { kind: "erase", removed: [], original: new Map(all.map((o, i) => [o.id, i] as [string, number])) };
    }
    for (let i = all.length - 1; i >= 0; i--) {
      const o = all[i];
      if (!ids.includes(o.id)) continue;
      all.splice(i, 1);
      this.gesture.removed.push({ object: o, index: this.gesture.original.get(o.id)! });
    }
  }
  /** The user lets go (engine.ts, `onPointerUp`; select.ts, `recordChanges`; eraser.ts,
   * `endDrag`). */
  drop() {
    const gesture = this.gesture;
    this.gesture = null;
    if (!gesture) return;
    if (gesture.kind === "erase") {
      this.eraseEnded(gesture.removed);
    } else {
      const now = new Map(this.board.objects.map((o) => [o.id, o] as [string, BoardObject]));
      const items: Change[] = [];
      for (const before of gesture.originals) {
        const after = now.get(before.id);
        if (after && after !== before) items.push({ before, after });
      }
      if (items.length) this.changed(this.board.record({ kind: "update", items }));
    }
    this.settle();
  }
  /** The drag that runs, if any. */
  get gestureKind() {
    return this.gesture?.kind ?? null;
  }
  get ids() {
    return this.board.objects.map((o) => o.id);
  }
  at(id: string) {
    return this.board.objects.find((o) => o.id === id) as Record<string, unknown> | undefined;
  }

  /** The drag ends without the user (the tools' `cancel`): a move puts back what it showed, an
   * eraser keeps what it took so far. */
  private cancel() {
    const gesture = this.gesture;
    this.gesture = null;
    if (!gesture) return;
    if (gesture.kind === "erase") return this.eraseEnded(gesture.removed);
    const byId = new Map(gesture.originals.map((o) => [o.id, o] as [string, BoardObject]));
    const all = this.board.objects;
    for (let i = 0; i < all.length; i++) all[i] = byId.get(all[i].id) ?? all[i];
  }
  private eraseEnded(removed: Placed[]) {
    if (removed.length) this.changed(this.board.record({ kind: "remove", items: removed.sort((a, b) => a.index - b.index) }));
  }
  /** After a gesture that left no change: the screen shows the shared board (engine.ts,
   * `settle`). */
  private settle() {
    if (this.gesture) return;
    const live = this.board.live();
    if (live.objects.length || live.hidden.length) this.board.reset();
  }
  /** Tells the room, as the engine does: a change that changed nothing is none. */
  private changed(patches: Patch[]) {
    if (patches.length === 0) return;
    for (const l of this.changeListeners) l(patches);
  }
}
