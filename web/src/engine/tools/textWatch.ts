// What the writers of a note, a shape's text and a text share when two people write in the same
// object (shared-board spec, "A text changed while it is open", "Asked before a text is
// replaced"): the text the field opened with, compared with the object's text in the room.
// Whole texts are compared, so formatted text can use this as it is (ADR-6HVTBDXA).
import type { Op } from "../board";
import { duplicatesOf } from "../clipboard";
import { grownHeight } from "../shapes";
import type { Measure } from "../text";
import type { BoardObject } from "../types";
import type { EditField } from "./field";
import type { ToolContext } from "./tool";

/** A text the user finished that differs from both the text they opened and the text the
 * object has now: the UI asks which to keep (Engine.onTextConflict). */
export interface TextConflict {
  /** The object written in. */
  id: string;
  /** The user's text. */
  mine: string;
  /** The text the object has now. */
  theirs: string;
  /** The name of the person who changed it, or null when the room did not say. */
  by: string | null;
  /** The object as it was when the user finished, for the copy should it be deleted meanwhile. */
  object: BoardObject;
}

/** The text of an object that has one; an object without, such as a shape with no text, has "". */
export function textOf(o: BoardObject): string {
  return "text" in o && typeof o.text === "string" ? o.text : "";
}

export class TextWatch {
  private by: string | null = null;
  private warned = false;

  /** `base`: the object's text when the field opened. */
  constructor(
    readonly id: string,
    private readonly base: string,
    private readonly field: EditField,
    private readonly ctx: ToolContext,
  ) {}

  /** After a board from the room: notes who changed the object, and when its text is no longer
   * the one the field opened with, says so in the field, once. */
  received(changedBy: ReadonlyMap<string, string>): void {
    const name = changedBy.get(this.id);
    if (name !== undefined) this.by = name;
    const theirs = this.theirs();
    if (this.warned || theirs === null || theirs === this.base) return;
    this.warned = true;
    this.field.warn(`${this.by ?? "Someone"} changed this text`);
  }

  /** Whether writing `mine` would replace a text someone else wrote since the field opened. */
  conflict(mine: string): TextConflict | null {
    const object = this.ctx.board.sharedObject(this.id);
    const theirs = object && textOf(object);
    if (!object || theirs === null || theirs === this.base || mine === this.base || mine === theirs) return null;
    return { id: this.id, mine, theirs, by: this.by, object };
  }

  /** The text of the object on the shared board, or null when it is gone. */
  theirs(): string | null {
    const o = this.ctx.board.sharedObject(this.id);
    return o ? textOf(o) : null;
  }
}

/** `o` with the text `text`, as writing it leaves it: a shape grows with it and keeps no empty
 * text; null for a text object left empty, which is not kept (text-tool and shape-text specs). */
function withText(o: BoardObject, text: string, measure: Measure): BoardObject | null {
  if (o.type === "note") return { ...o, text };
  if (o.type === "text") return text.trim() === "" ? null : { ...o, text };
  if (o.type !== "shape") return null;
  const shape = { ...o };
  if (text === "") delete shape.text;
  else shape.text = text;
  shape.h = grownHeight(shape, measure);
  return shape;
}

/** What keeping the user's text of `conflict`, or both texts, changes on `objects`: the text set
 * on the object, or a copy with the user's text placed as a duplicate is (shared-board spec,
 * "What keeping both and keeping one leave"). Null when there is nothing to change: keeping one's
 * own text of an object someone deleted, as deletion wins (ADR-6HM0645P). */
export function resolvedText(objects: readonly BoardObject[], conflict: TextConflict, keep: "mine" | "both", measure: Measure): Op | null {
  const index = objects.findIndex((o) => o.id === conflict.id);
  const now = index >= 0 ? objects[index] : null;
  if (keep === "mine") {
    if (!now) return null;
    const after = withText(now, conflict.mine, measure);
    return after ? { kind: "update", items: [{ before: now, after }] } : { kind: "remove", items: [{ object: now, index }] };
  }
  const mine = withText(now ?? conflict.object, conflict.mine, measure);
  if (!mine) return null;
  const [copy] = duplicatesOf([mine], measure);
  return copy ? { kind: "add", items: [{ object: copy, index: objects.length }] } : null;
}
