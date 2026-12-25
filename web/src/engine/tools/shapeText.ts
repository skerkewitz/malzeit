// Writing the text of a shape (shape-text spec): a field over the shape's text area. While it
// is open the shape is changed on the board directly, growing with its text if it grows, and
// one operation is recorded when it closes, so undo sees one step (design of add-shapes,
// "Writing").
import { toScreen } from "../camera";
import { alignOf, grown, grownHeight, layoutShapeText, resized, widthFor } from "../shapes";
import { faceOf } from "../text";
import { blockHeight } from "../textLayout";
import { boardPlace, middleOf } from "../turn";
import type { ShapeObject } from "../types";
import { EditField, lettering, type FieldOwner } from "./field";
import { textOf, TextWatch } from "./textWatch";
import type { Tool, ToolContext } from "./tool";

interface Editing {
  field: EditField;
  id: string;
  /** The shape as it was when it opened. */
  original: ShapeObject;
  /** Whether someone else changes its text meanwhile. */
  watch: TextWatch;
  /** The size before the shape first grew with the text being written, and the size it grew to. */
  grew: { from: { w: number; h: number }; to: { w: number; h: number } } | null;
}

export class ShapeWriter implements Tool, FieldOwner {
  readonly cursor = "text";
  private editing: Editing | null = null;
  /** What was written in last. */
  private written: string | null = null;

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
    const field = new EditField(this.ctx.container, this, { label: "Shape text", wrap: true, markdownKeys: () => this.current(id)?.markdown === true });
    this.editing = { field, id, original, watch: new TextWatch(id, textOf(original), field, this.ctx), grew: null };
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
      const from = editing.grew?.from ?? { w: shape.w, h: shape.h };
      shape = resized(shape, { w: widthFor(shape)(h), h });
      editing.grew = { from, to: { w: shape.w, h } };
      this.replace(shape);
      this.ctx.sceneChanged();
    }
    const { size, lines, top, area } = layoutShapeText(shape, text, this.ctx.measure);
    const view = this.ctx.view();
    // At an angle the field is upright, at the middle of the place the text has in the turned shape.
    const middle = middleOf(area);
    const at = boardPlace(middle, shape);
    const [sx, sy] = toScreen(view, area.x + at.x - middle.x, top + at.y - middle.y);
    const { room, style } = lettering(faceOf(shape, text), size * view.zoom);
    Object.assign(editing.field.element.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      width: `${area.w * view.zoom + room}px`,
      height: `${Math.ceil(blockHeight(Math.max(1, lines.length), size) * view.zoom) + 1}px`,
      fontSize: `${size * view.zoom}px`,
      ...style,
      color: shape.textColor ?? shape.color,
      textAlign: alignOf(shape),
    });
    editing.field.placed();
  }

  finish(): void {
    const editing = this.editing;
    if (!editing) return;
    this.editing = null;
    this.written = editing.id;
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
    let final: ShapeObject = { ...shape };
    if (text.trim() === "") delete final.text;
    else final.text = text;
    // Markdown shows without its marks and addresses: the shape is as tall as that needs, and not
    // as the source needed, unless its size changed otherwise meanwhile.
    const { grew } = editing;
    if (final.markdown && grew && final.w === grew.to.w && final.h === grew.to.h) final = resized(final, grew.from);
    final = grown(final, this.ctx.measure);
    this.replace(final);
    if (final.text !== original.text || final.h !== original.h || final.w !== original.w) {
      this.ctx.record({ kind: "update", items: [{ before: original, after: final }] });
    } else {
      this.ctx.board.showShared(shape.id);
    }
    this.ctx.sceneChanged();
    if (conflict) this.ctx.textConflict(conflict);
  }

  ended(): void {
    if (this.written !== null) this.ctx.written(this.written);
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
