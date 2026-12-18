// The board's objects as an ordered list (drawing order), changed only through operations.
// Operations are data, so undo works on them, and later live collaboration can too.
import type { BoardObject } from "./types";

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
    case "batch":
      for (const part of op.ops) applyOp(objects, part);
      return;
  }
}

export function invertOp(op: Op): Op {
  switch (op.kind) {
    case "add":
      return { kind: "remove", items: op.items };
    case "remove":
      return { kind: "add", items: op.items };
    case "update":
      return { kind: "update", items: op.items.map(({ before, after }) => ({ before: after, after: before })) };
    case "batch":
      return { kind: "batch", ops: op.ops.map(invertOp).reverse() };
  }
}

/** Where each object stands in `objects`, for an op that removes them. */
export function placesOf(objects: BoardObject[], ids: Iterable<string>): Placed[] {
  const wanted = new Set(ids);
  const items: Placed[] = [];
  objects.forEach((object, index) => {
    if (wanted.has(object.id)) items.push({ object, index });
  });
  return items;
}

/** The board's objects with an undo and a redo stack of operations. */
export class Board {
  readonly objects: BoardObject[] = [];
  private readonly undoStack: Op[] = [];
  private readonly redoStack: Op[] = [];

  /** Applies a new change; it can be undone, and it ends what could be redone. */
  commit(op: Op): void {
    applyOp(this.objects, op);
    this.undoStack.push(op);
    this.redoStack.length = 0;
  }

  /** Records a change that is already applied to `objects`, such as an eraser drag. */
  record(op: Op): void {
    this.undoStack.push(op);
    this.redoStack.length = 0;
  }

  undo(): boolean {
    const op = this.undoStack.pop();
    if (!op) return false;
    applyOp(this.objects, invertOp(op));
    this.redoStack.push(op);
    return true;
  }

  redo(): boolean {
    const op = this.redoStack.pop();
    if (!op) return false;
    applyOp(this.objects, op);
    this.undoStack.push(op);
    return true;
  }

  /** Puts `objects` in place of everything on the board and forgets the history. */
  replace(objects: BoardObject[]): void {
    this.objects.splice(0, this.objects.length, ...objects);
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }
}
