// The note tool: a click places a sticky note and opens it, a click on a note opens that
// note (sticky-notes spec). While a note is open it is changed on the board directly, and one
// operation is recorded when it closes, so undo sees one step (design of add-sticky-notes).
import { toScreen } from "../camera";
import { hits } from "../hit";
import { newId } from "../ids";
import { fitNote, NOTE_PADDING, NOTE_SIZE } from "../note";
import { LINE_HEIGHT } from "../text";
import type { NoteObject } from "../types";
import { EditField } from "./field";
import type { Point, Tool, ToolContext } from "./tool";

interface Editing {
  field: EditField;
  id: string;
  /** The note as it was when it opened, or null for a new one. */
  original: NoteObject | null;
}

export class NoteTool implements Tool {
  readonly cursor = "text";
  private editing: Editing | null = null;
  /** Where the pointer went down, or null when that press finished a note. */
  private pressed: Point | null = null;
  private pressing = false;

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point): void {
    this.pressing = true;
    // A press while writing only finishes the note (spec: no new note appears).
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
    this.place();
  }

  styleChanged(): void {
    // Picking a note colour recolours the open note (spec: "Recolour the open note").
    const note = this.current();
    const color = this.ctx.style().noteColor;
    if (!note || note.color === color) return;
    this.replace({ ...note, color });
    this.ctx.sceneChanged();
  }

  finish(): void {
    const editing = this.editing;
    if (!editing) return;
    this.editing = null;
    editing.field.close();
    this.ctx.editing.delete(editing.id);
    const note = this.current(editing.id);
    if (!note) return;
    const final: NoteObject = { ...note, text: editing.field.value };
    const index = this.replace(final);
    const { original } = editing;
    // An empty note stays: unlike an empty text, it can be seen.
    if (!original) this.ctx.record({ kind: "add", items: [{ object: final, index }] });
    else if (final.text !== original.text || final.color !== original.color) {
      this.ctx.record({ kind: "update", items: [{ before: original, after: final }] });
    }
    this.ctx.sceneChanged();
  }

  /** Puts the field over the note's inner area, with the font size the layout gives. */
  place(): void {
    const editing = this.editing;
    const note = this.current();
    if (!editing || !note) return;
    const { size, lines } = fitNote(editing.field.value, note.w, note.h, this.ctx.measure);
    const view = this.ctx.view();
    const blockHeight = lines.length * LINE_HEIGHT * size;
    const [sx, sy] = toScreen(view, note.x + NOTE_PADDING, note.y + (note.h - blockHeight) / 2);
    Object.assign(editing.field.element.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      width: `${(note.w - 2 * NOTE_PADDING) * view.zoom}px`,
      height: `${Math.ceil(blockHeight * view.zoom) + 1}px`,
      fontSize: `${size * view.zoom}px`,
      color: "#1e1e1e",
    });
  }

  /** Opens the text or note at `p`, or a new one there. */
  open(p: Point): void {
    const objects = this.ctx.board.objects;
    let original: NoteObject | null = null;
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.type === "note" && hits(o, p.x, p.y, 0, this.ctx.measure)) {
        original = o;
        break;
      }
    }
    let id: string;
    if (original) {
      id = original.id;
    } else {
      const half = NOTE_SIZE / 2;
      const note: NoteObject = {
        id: newId(),
        type: "note",
        x: p.x - half,
        y: p.y - half,
        w: NOTE_SIZE,
        h: NOTE_SIZE,
        text: "",
        color: this.ctx.style().noteColor,
      };
      objects.push(note);
      id = note.id;
    }
    const field = new EditField(this.ctx.container, this, { label: "Note", wrap: true });
    this.editing = { field, id, original };
    this.ctx.editing.add(id);
    this.ctx.sceneChanged();
    field.focus(original?.text ?? "");
  }

  /** The open note as it is on the board now. */
  private current(id = this.editing?.id): NoteObject | null {
    const note = this.ctx.board.objects.find((o) => o.id === id);
    return note?.type === "note" ? note : null;
  }

  /** Puts `note` in the place of the object with its id; returns that place. */
  private replace(note: NoteObject): number {
    const objects = this.ctx.board.objects;
    const index = objects.findIndex((o) => o.id === note.id);
    objects[index] = note;
    return index;
  }
}
