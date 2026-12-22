// Writing the text of a shape (shape-text spec): a field over the shape's text area. While it
// is open the shape is changed on the board directly, growing with its text if it grows, and
// one operation is recorded when it closes, so undo sees one step (design of add-shapes,
// "Writing").
import { toScreen } from "../camera";
import { grownHeight, layoutShapeText, widthFor } from "../shapes";
import { blockHeight } from "../textLayout";
import type { ShapeObject } from "../types";
import { EditField } from "./field";
import { textOf, TextWatch } from "./textWatch";
import type { Tool, ToolContext } from "./tool";

interface Editing {
  field: EditField;
  id: string;
  /** The shape as it was when it opened. */
  original: ShapeObject;
  /** Whether someone else changes its text meanwhile. */
  watch: TextWatch;
}

export class ShapeWriter implements Tool {
  readonly cursor = "text";
  private editing: Editing | null = null;

  constructor(private readonly ctx: ToolContext) {}

  down(): void {}
  move(): void {}
  up(): void {}
  cancel(): void {}
  preview(): void {}

  busy(): boolean {
    return false;
  }

  viewChanged(): void {
    this.place();
  }

  /** Opens the shape `id` for writing, with the caret at the end of its text. */
  open(id: string): void {
    this.finish();
    const original = this.current(id);
    if (!original) return;
    const field = new EditField(this.ctx.container, this, { label: "Shape text", wrap: true });
    this.editing = { field, id, original, watch: new TextWatch(id, textOf(original), field, this.ctx) };
    this.ctx.editing.add(id);
    this.ctx.sceneChanged();
    field.focus(original.text ?? "");
  }

  /** A board from the room arrived (TextWatch.received). */
  received(changedBy: ReadonlyMap<string, string>): void {
    this.editing?.watch.received(changedBy);
  }

  /** Grows the shape with its text if it grows, and puts the field over its text area, in the
   * size the layout gives. */
  place(): void {
    const editing = this.editing;
    let shape = this.current();
    if (!editing || !shape) return;
    const text = editing.field.value;
    const h = grownHeight(shape, this.ctx.measure, text);
    if (h !== shape.h) {
      shape = { ...shape, h, w: widthFor(shape)(h) };
      this.replace(shape);
      this.ctx.sceneChanged();
    }
    const { size, lines, top, area } = layoutShapeText(shape, text, this.ctx.measure);
    const view = this.ctx.view();
    const [sx, sy] = toScreen(view, area.x, top);
    Object.assign(editing.field.element.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      width: `${area.w * view.zoom}px`,
      height: `${Math.ceil(blockHeight(Math.max(1, lines.length), size) * view.zoom) + 1}px`,
      fontSize: `${size * view.zoom}px`,
      color: shape.color,
    });
    editing.field.placed();
  }

  finish(): void {
    const editing = this.editing;
    if (!editing) return;
    this.editing = null;
    editing.field.close();
    this.ctx.editing.delete(editing.id);
    const shape = this.current(editing.id);
    if (!shape) return;
    // Text of only spaces and line breaks is not kept (shape-text spec).
    const typed = editing.field.value;
    const mine = typed.trim() === "" ? "" : typed;
    const { original, watch } = editing;
    const conflict = watch.conflict(mine);
    // Until the user chooses, and when they did not change it, the text stays the one the room has.
    const text = conflict || mine === textOf(original) ? (watch.theirs() ?? mine) : mine;
    const final: ShapeObject = { ...shape };
    if (text.trim() === "") delete final.text;
    else final.text = text;
    final.h = grownHeight(final, this.ctx.measure);
    final.w = widthFor(shape)(final.h);
    this.replace(final);
    if (final.text !== original.text || final.h !== original.h || final.w !== original.w) {
      this.ctx.record({ kind: "update", items: [{ before: original, after: final }] });
    }
    this.ctx.sceneChanged();
    if (conflict) this.ctx.textConflict(conflict);
  }

  /** The open shape as it is on the board now. */
  private current(id = this.editing?.id): ShapeObject | null {
    const shape = this.ctx.board.objects.find((o) => o.id === id);
    return shape?.type === "shape" ? shape : null;
  }

  private replace(shape: ShapeObject): void {
    const objects = this.ctx.board.objects;
    const index = objects.findIndex((o) => o.id === shape.id);
    if (index >= 0) objects[index] = shape;
  }
}
