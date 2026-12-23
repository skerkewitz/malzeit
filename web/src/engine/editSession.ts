// Editing fields of one object, such as a diagram's source or an image's name: the board shows
// each change at once, and the whole edit is one step in the history (undo-history spec).
import { applyOp, beforesOf, type Change, type Op } from "./board";
import { followUps } from "./connectors";
import type { Measure } from "./text";
import type { BoardObject } from "./types";

type OfType<T extends BoardObject["type"]> = Extract<BoardObject, { type: T }>;

export class EditSession {
  /** The object being edited, and every object the edit changed as it was before. */
  private open: { id: string; befores: Map<string, BoardObject> } | null = null;

  /** `objects` is the list on screen (Board.objects), which the edit changes in place. */
  constructor(
    private readonly objects: BoardObject[],
    private readonly measure: Measure,
  ) {}

  /** The id of the object being edited, or null. */
  get id(): string | null {
    return this.open?.id ?? null;
  }

  begin(id: string): void {
    this.open = { id, befores: new Map() };
  }

  /** The object being edited as it is now, when it is of type `type`. */
  object<T extends BoardObject["type"]>(type: T): OfType<T> | null {
    const o = this.open && this.objects.find((x) => x.id === this.open!.id);
    return o?.type === type ? (o as OfType<T>) : null;
  }

  /** Puts `after` in place of the object being edited, with the ends stuck to it; false when no
   * such object is being edited. */
  change(after: BoardObject): boolean {
    const at = this.objects.findIndex((o) => o.id === after.id);
    if (!this.open || this.open.id !== after.id || at < 0) return false;
    this.keep(this.objects[at]);
    this.objects[at] = after;
    const items = followUps(this.objects, new Set([after.id]), this.measure);
    for (const { before } of items) this.keep(before);
    applyOp(this.objects, { kind: "update", items });
    return true;
  }

  /** Puts back everything the edit changed, so that ending it gives nothing. The edit stays
   * open. */
  revert(): void {
    for (const [id, before] of this.open?.befores ?? []) {
      const at = this.objects.findIndex((o) => o.id === id);
      if (at >= 0) this.objects[at] = before;
    }
  }

  /** What the edit did before `op`, which changed its object as well and is applied already, or null
   * for nothing. The edit goes on from there. `finish` gives the edited object what the edit had
   * still to bring. */
  split(op: Op, finish: (o: BoardObject) => BoardObject): Op | null {
    if (!this.open) return null;
    const { id, befores } = this.open;
    const now = new Map(this.objects.map((o) => [o.id, o] as [string, BoardObject]));
    const reached = new Map([...now, ...beforesOf(op)]);
    const items: Change[] = [];
    for (const key of new Set([id, ...befores.keys()])) {
      const o = reached.get(key);
      if (!o) continue;
      const before = befores.get(key) ?? o;
      const after = key === id ? finish(o) : o;
      if (after !== before) items.push({ before, after });
    }
    befores.clear();
    return items.length ? { kind: "update", items } : null;
  }

  /** Ends the edit: what it changed as one operation, already applied, or null for nothing. */
  end(): Op | null {
    if (!this.open) return null;
    const now = new Map(this.objects.map((o) => [o.id, o] as [string, BoardObject]));
    const items: Change[] = [];
    for (const [id, before] of this.open.befores) {
      const after = now.get(id);
      if (after && after !== before) items.push({ before, after });
    }
    this.open = null;
    return items.length ? { kind: "update", items } : null;
  }

  private keep(before: BoardObject): void {
    if (!this.open!.befores.has(before.id)) this.open!.befores.set(before.id, before);
  }
}
