// What the text tool and the note tool share: a press finishes the field that is open, and
// the release opens one where the pointer is, so the press does not take the focus away from
// the new field again (text-tool and sticky-notes specs).
import { Groups } from "../groups";
import { hits } from "../hit";
import type { BoardObject } from "../types";
import type { FieldOwner } from "./field";
import type { Point, Tool, ToolContext } from "./tool";

export abstract class WritingTool implements Tool, FieldOwner {
  /** A press while writing only finishes it. */
  get cursor(): string {
    if (this.writing()) return "default";
    return this.onOne ? "text" : this.newCursor;
  }

  /** The pointer where a click adds a new object. */
  protected abstract readonly newCursor: string;

  /** Whether the pointer is on an object that a click opens; elsewhere it adds one. */
  private onOne = false;

  hover(p: Point): void {
    this.onOne = this.openedAt(p) !== null;
  }

  /** The object that a click at `p` opens for writing, or null where it adds one. */
  protected abstract openedAt(p: Point): BoardObject | null;

  /** Where the pointer went down, or null when that press finished the open field. */
  private pressed: Point | null = null;
  private pressing = false;

  constructor(protected readonly ctx: ToolContext) {}

  /** Whether a field is open. */
  protected abstract writing(): boolean;

  /** Ends writing and puts what was written on the board. */
  abstract finish(): void;

  /** Opens the object at `p` for writing, or a new one there. */
  abstract open(p: Point): void;

  /** Puts the field over what is being written. */
  abstract place(): void;

  down(p: Point): void {
    this.pressing = true;
    // A press while writing only finishes it (specs: no new field opens, no new note appears).
    this.pressed = this.writing() ? null : p;
    this.finish();
  }

  move(): void {}

  up(): void {
    this.pressing = false;
    const p = this.pressed;
    this.pressed = null;
    if (p) this.open(p);
  }

  cancel(): void {
    this.pressing = false;
    this.pressed = null;
  }

  preview(): void {}

  busy(): boolean {
    return this.pressing;
  }

  viewChanged(): void {
    this.place();
  }

  /** The topmost object of `type` at `p` that is not locked, within `reach` canvas units. */
  protected topmost<K extends BoardObject["type"]>(type: K, p: Point, reach: number): Extract<BoardObject, { type: K }> | null {
    const objects = this.ctx.board.objects;
    const groups = new Groups(objects);
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.type === type && !groups.locked(o.id) && hits(o, p.x, p.y, reach, this.ctx.measure)) return o as Extract<BoardObject, { type: K }>;
    }
    return null;
  }
}
