// The text tool: a click opens a field to write in, a click on a text opens that text
// (text-tool spec).
import { toScreen } from "../camera";
import { newId } from "../ids";
import { LINE_HEIGHT, splitLines } from "../text";
import type { TextObject } from "../types";
import { ERASER_REACH } from "./eraser";
import { EditField } from "./field";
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
  color: string;
  /** Whether the text is Markdown; the field shows its source either way. */
  markdown: boolean;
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
    const { color, textSize, textMarkdown } = this.ctx.style();
    editing.color = color;
    editing.size = textSize;
    editing.markdown = textMarkdown;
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
        this.ctx.commit({ kind: "update", items: [{ before: original, after: { ...original, text } }] });
      }
      this.ctx.sceneChanged();
    } else if (!empty) {
      const { x, y, size, color, markdown } = editing;
      const object: TextObject = { id: newId(), type: "text", x, y, text, size, color, ...(markdown && { markdown: true }) };
      this.ctx.commit({ kind: "add", items: [{ object, index: this.ctx.board.objects.length }] });
      this.written = object.id;
    }
  }

  /** Opens the text at `p`, or a new one there. */
  open(p: Point): void {
    const original = this.openedAt(p);
    const { color, textSize, textMarkdown } = this.ctx.style();
    const field = new EditField(this.ctx.container, this, { label: "Text", wrap: false, markdownKeys: () => this.editing?.markdown === true });
    this.editing = original
      ? { field, original, watch: new TextWatch(original.id, original.text, field, this.ctx), x: original.x, y: original.y, size: original.size, color: original.color, markdown: original.markdown === true }
      : { field, original: null, watch: null, x: p.x, y: p.y, size: textSize, color, markdown: textMarkdown };
    if (original) {
      this.ctx.editing.add(original.id);
      this.ctx.sceneChanged();
    }
    field.focus(original?.text ?? "");
  }

  /** Puts the field over the text's place on the canvas, at the zoomed size. */
  place(): void {
    if (!this.editing) return;
    const { field, x, y, size, color } = this.editing;
    const view = this.ctx.view();
    const [sx, sy] = toScreen(view, x, y);
    const fontSize = size * view.zoom;
    const lines = splitLines(field.value);
    const textWidth = Math.max(0, ...lines.map((line) => this.ctx.measure(line, size)));
    // Room for the caret after the last character.
    const width = (textWidth + size * 0.5) * view.zoom;
    Object.assign(field.element.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      fontSize: `${fontSize}px`,
      color,
      width: `${Math.ceil(width)}px`,
      height: `${Math.ceil(lines.length * LINE_HEIGHT * fontSize)}px`,
    });
    field.placed();
  }
}
