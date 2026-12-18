// The text tool: a click opens a field to write in, a click on a text opens that text
// (text-tool spec). The field is a plain <textarea> over the canvas (ADR-6HK9Y68F).
import { toScreen } from "../camera";
import { hits } from "../hit";
import { newId } from "../ids";
import { textSizeFor } from "../style";
import { FONT_FAMILY, LINE_HEIGHT, splitLines } from "../text";
import type { TextObject } from "../types";
import { ERASER_REACH } from "./eraser";
import type { Point, Tool, ToolContext } from "./tool";

interface Editing {
  field: HTMLTextAreaElement;
  /** The text as it is on the board, or null for a new one. */
  original: TextObject | null;
  x: number;
  y: number;
  size: number;
  color: string;
}

export class TextTool implements Tool {
  readonly cursor = "text";
  private editing: Editing | null = null;
  /** Where the pointer went down, or null when that press finished a text. */
  private pressed: Point | null = null;
  private pressing = false;

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point): void {
    this.pressing = true;
    // A press while writing only finishes the text (spec: no new field opens).
    this.pressed = this.editing ? null : p;
    this.finish();
  }

  move(): void {}

  up(): void {
    this.pressing = false;
    const p = this.pressed;
    this.pressed = null;
    // The field opens on release, so the press does not take the focus away from it again.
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
    if (this.editing) this.place(this.editing);
  }

  styleChanged(): void {
    // The selected style applies to a text that is not on the board yet.
    const editing = this.editing;
    if (!editing || editing.original) return;
    const { color, width } = this.ctx.style();
    editing.color = color;
    editing.size = textSizeFor(width);
    this.place(editing);
  }

  finish(): void {
    const editing = this.editing;
    if (!editing) return;
    this.editing = null;
    const { field, original } = editing;
    field.removeEventListener("blur", this.onBlur);
    field.remove();
    const text = field.value;
    const empty = text.trim() === "";
    if (original) {
      this.ctx.hidden.delete(original.id);
      if (empty) {
        const index = this.ctx.board.objects.findIndex((o) => o.id === original.id);
        if (index >= 0) this.ctx.commit({ kind: "remove", items: [{ object: original, index }] });
      } else if (text !== original.text) {
        this.ctx.commit({ kind: "update", before: original, after: { ...original, text } });
      }
      this.ctx.sceneChanged();
    } else if (!empty) {
      const { x, y, size, color } = editing;
      const object: TextObject = { id: newId(), type: "text", x, y, text, size, color };
      this.ctx.commit({ kind: "add", items: [{ object, index: this.ctx.board.objects.length }] });
    }
  }

  private open(p: Point): void {
    const reach = ERASER_REACH / this.ctx.view().zoom;
    const objects = this.ctx.board.objects;
    let original: TextObject | null = null;
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.type === "text" && hits(o, p.x, p.y, reach, this.ctx.measure)) {
        original = o;
        break;
      }
    }
    const { color, width } = this.ctx.style();
    const editing: Editing = original
      ? { field: this.makeField(), original, x: original.x, y: original.y, size: original.size, color: original.color }
      : { field: this.makeField(), original: null, x: p.x, y: p.y, size: textSizeFor(width), color };
    editing.field.value = original?.text ?? "";
    this.editing = editing;
    if (original) {
      this.ctx.hidden.add(original.id);
      this.ctx.sceneChanged();
    }
    this.ctx.container.append(editing.field);
    this.place(editing);
    editing.field.focus();
    const end = editing.field.value.length;
    editing.field.setSelectionRange(end, end);
  }

  private makeField(): HTMLTextAreaElement {
    const field = document.createElement("textarea");
    field.wrap = "off";
    field.spellcheck = false;
    field.setAttribute("aria-label", "Text");
    Object.assign(field.style, {
      position: "absolute",
      margin: "0",
      padding: "0",
      border: "0",
      outline: "1px dashed #adb5bd",
      background: "transparent",
      resize: "none",
      overflow: "hidden",
      whiteSpace: "pre",
      fontFamily: FONT_FAMILY,
      lineHeight: String(LINE_HEIGHT),
    });
    field.addEventListener("input", () => this.editing && this.place(this.editing));
    field.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.finish();
      }
    });
    field.addEventListener("blur", this.onBlur);
    return field;
  }

  /** Leaving the field for another element of the page finishes the text; switching to
   * another window does not, so a text survives a look at the call. */
  private readonly onBlur = (): void => {
    if (document.hasFocus()) this.finish();
  };

  /** Puts the field over the text's place on the canvas, at the zoomed size. */
  private place(editing: Editing): void {
    const { field, x, y, size, color } = editing;
    const view = this.ctx.view();
    const [sx, sy] = toScreen(view, x, y);
    const fontSize = size * view.zoom;
    const lines = splitLines(field.value);
    const textWidth = Math.max(0, ...lines.map((line) => this.ctx.measure(line, size)));
    // Room for the caret after the last character.
    const width = (textWidth + size * 0.5) * view.zoom;
    Object.assign(field.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      fontSize: `${fontSize}px`,
      color,
      width: `${Math.ceil(width)}px`,
      height: `${Math.ceil(lines.length * LINE_HEIGHT * fontSize)}px`,
    });
  }
}
