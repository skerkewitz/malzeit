// The text tool: a click opens a field to write in, a click on a text opens that text
// (text-tool spec).
import { toScreen } from "../camera";
import { newId } from "../ids";
import { newTextIn, type NewText } from "../style";
import { faceOf, LINE_HEIGHT, measureIn } from "../text";
import { typedLines } from "../textObject";
import { keptInPlace, ownBox } from "../transform";
import { angleOf, middleOf } from "../turn";
import type { TextObject } from "../types";
import { ERASER_REACH } from "./eraser";
import { EditField, lettering } from "./field";
import { NEW_TEXT } from "./pointers";
import { TextWatch } from "./textWatch";
import type { Point } from "./tool";
import { WritingTool } from "./writing";

interface Editing {
  field: EditField;
  /** The text as it is on the board, or null for a new one. */
  original: TextObject | null;
  /** Whether someone else changes it meanwhile; null for a new text, which nobody else has. */
  watch: TextWatch | null;
  x: number;
  y: number;
  size: number;
  /** The width of a text that has one; a new one never does. */
  w: number | undefined;
  color: string;
  /** Whether the text is Markdown, the field showing its source either way, and how its letters are set. */
  look: NewText;
}

export class TextTool extends WritingTool {
  private editing: Editing | null = null;

  protected readonly newCursor = NEW_TEXT;

  protected openedAt(p: Point): TextObject | null {
    return this.topmost("text", p, ERASER_REACH / this.ctx.view().zoom);
  }

  protected writing(): boolean {
    return this.editing !== null;
  }

  styleChanged(): void {
    // The selected style applies to a text that is not on the board yet.
    const editing = this.editing;
    if (!editing || editing.original) return;
    const style = this.ctx.style();
    editing.color = style.color;
    editing.size = style.textSize;
    editing.look = newTextIn(style);
    this.place();
  }

  /** A board from the room arrived (TextWatch.received). */
  received(changedBy: ReadonlyMap<string, string>): void {
    this.editing?.watch?.received(changedBy);
  }

  finish(): void {
    const editing = this.editing;
    if (!editing) return;
    this.editing = null;
    const { field, original, watch } = editing;
    this.written = original?.id ?? null;
    field.close();
    const text = field.value;
    const empty = text.trim() === "";
    const conflict = watch?.conflict(empty ? "" : text) ?? null;
    // One that was added empty, at the end of a connector, and stayed so, goes away again
    // (connect-from-dots spec, "Leave the end loose"), unless someone else wrote in it meanwhile.
    const leftEmpty = empty && original?.text === "" && !watch?.theirs();
    if (original && !leftEmpty && (conflict || text === original.text)) {
      // Until the user chooses, and when they did not change it, the text stays the one the room has.
      this.ctx.editing.delete(original.id);
      this.ctx.sceneChanged();
      if (conflict) this.ctx.textConflict(conflict);
    } else if (original) {
      this.ctx.editing.delete(original.id);
      if (empty) {
        const index = this.ctx.board.objects.findIndex((o) => o.id === original.id);
        if (index >= 0) this.ctx.commit({ kind: "remove", items: [{ object: original, index }] });
      } else if (text !== original.text) {
        // From where it is now: someone else may have moved or turned it meanwhile.
        const now = this.ctx.board.objects.find((o) => o.id === original.id);
        const before = now?.type === "text" ? now : original;
        this.ctx.commit({ kind: "update", items: [{ before, after: keptInPlace(before, { ...before, text }, this.ctx.measure) }] });
      }
      this.ctx.sceneChanged();
    } else if (!empty) {
      const { x, y, size, color, look } = editing;
      const object: TextObject = { id: newId(), type: "text", x, y, text, size, color, ...look };
      this.ctx.commit({ kind: "add", items: [{ object, index: this.ctx.board.objects.length }] });
      this.written = object.id;
    }
  }

  /** Opens the text at `p`, or a new one there. */
  open(p: Point): void {
    this.write(this.openedAt(p), p);
  }

  openObject(id: string): void {
    const text = this.ctx.board.objects.find((o) => o.id === id);
    if (text?.type === "text") this.write(text, text);
  }

  /** Opens the field over `original`, or for null at `p` for a new text. */
  private write(original: TextObject | null, p: Point): void {
    const style = this.ctx.style();
    const field = new EditField(this.ctx.container, this, { label: "Text", wrap: original?.w === undefined ? false : "left", markdownKeys: () => this.editing?.look.markdown === true });
    this.editing = original
      ? { field, original, watch: new TextWatch(original.id, original.text, field, this.ctx), x: original.x, y: original.y, size: original.size, w: original.w, color: original.color, look: original }
      : { field, original: null, watch: null, x: p.x, y: p.y, size: style.textSize, w: undefined, color: style.color, look: newTextIn(style) };
    if (original) {
      // At an angle the field is upright, with its text, as typed, about the middle of the one on the board.
      if (angleOf(original)) {
        const { x, y } = middleOf(ownBox(original, this.ctx.measure));
        const { w, h } = this.typedSize(original, original.text);
        Object.assign(this.editing, { x: x - w / 2, y: y - h / 2 });
      }
      this.ctx.editing.add(original.id);
      this.ctx.sceneChanged();
    }
    field.focus(original?.text ?? "");
  }

  /** The size of `text` as typed, in the look of the text being written. */
  private typedSize(look: Pick<TextObject, "size" | "w" | "font" | "weight" | "letterSpacing">, text: string): { w: number; h: number } {
    const { measure } = this.ctx;
    const lines = typedLines(text, look, measure);
    const inIt = measureIn(measure, faceOf(look, text));
    return { w: look.w ?? Math.max(0, ...lines.map((line) => inIt(line, look.size))), h: lines.length * LINE_HEIGHT * look.size };
  }

  /** Puts the field over the text's place on the canvas, at the zoomed size. */
  place(): void {
    if (!this.editing) return;
    const { field, x, y, size, w, color, look } = this.editing;
    const view = this.ctx.view();
    const [sx, sy] = toScreen(view, x, y);
    const fontSize = size * view.zoom;
    const { font, weight, letterSpacing } = look;
    const typed = this.typedSize({ size, ...(w !== undefined && { w }), ...(font && { font }), ...(weight && { weight }), ...(letterSpacing && { letterSpacing }) }, field.value);
    const { room, style } = lettering(faceOf(look, field.value), fontSize);
    // As wide as the lines, with room for the caret after the last character; with a width that one exactly,
    // so that the field wraps where the board does.
    const width = (w === undefined ? Math.ceil((typed.w + size * 0.5) * view.zoom) : w * view.zoom) + room;
    Object.assign(field.element.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      fontSize: `${fontSize}px`,
      ...style,
      color,
      width: `${width}px`,
      height: `${Math.ceil(typed.h * view.zoom)}px`,
    });
    field.placed();
  }
}
