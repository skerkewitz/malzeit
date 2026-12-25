// The note tool: a click places a sticky note and opens it, a click on a note opens that
// note (sticky-notes spec). While a note is open it is changed on the board directly, and one
// operation is recorded when it closes, so undo sees one step (design of add-sticky-notes).
import { toScreen } from "../camera";
import type { StyleChanges } from "../commands";
import { newId } from "../ids";
import { fitNote, noteTextColor, NOTE_PADDING, NOTE_SIZE } from "../note";
import { snapBox } from "../snap";
import { refonted, remarked } from "../style";
import { familyOf, inFont, LINE_HEIGHT } from "../text";
import type { BoardObject, NoteObject } from "../types";
import { EditField } from "./field";
import { NEW_NOTE } from "./pointers";
import { TextWatch } from "./textWatch";
import type { Point } from "./tool";
import { WritingTool } from "./writing";

interface Editing {
  field: EditField;
  id: string;
  /** The note as it was when it opened, or null for a new one. */
  original: NoteObject | null;
  /** Whether someone else changes its text meanwhile; null for a new note, which nobody else has. */
  watch: TextWatch | null;
}

export class NoteTool extends WritingTool {
  private editing: Editing | null = null;

  protected readonly newCursor = NEW_NOTE;

  protected openedAt(p: Point): NoteObject | null {
    return this.topmost("note", p, 0);
  }

  protected writing(): boolean {
    return this.editing !== null;
  }

  styleChanged(changes: StyleChanges): void {
    // Picking a note colour recolours the open note (spec: "Recolour the open note"), and the
    // Markdown switch turns Markdown on or off for it (formatted-text spec, "Markdown switch").
    const note = this.current();
    if (!note) return;
    const { noteColor, noteMarkdown, font } = this.ctx.style();
    // Only what was picked: a new colour leaves an older note in the system's font and as typed.
    let next: BoardObject = changes.noteColor === undefined ? note : { ...note, color: noteColor };
    if (changes.markdown !== undefined) next = remarked(next, noteMarkdown);
    if (changes.font !== undefined) next = refonted(next, font);
    if (JSON.stringify(next) === JSON.stringify(note)) return;
    this.replace(next as NoteObject);
    this.place();
    this.ctx.sceneChanged();
  }

  /** A board from the room arrived (TextWatch.received). */
  received(changedBy: ReadonlyMap<string, string>): void {
    this.editing?.watch?.received(changedBy);
  }

  finish(): void {
    const editing = this.editing;
    if (!editing) return;
    this.editing = null;
    this.written = editing.id;
    editing.field.close();
    this.ctx.editing.delete(editing.id);
    const note = this.current(editing.id);
    if (!note) return;
    const { original, watch } = editing;
    const mine = editing.field.value;
    const conflict = watch?.conflict(mine) ?? null;
    // Until the user chooses, and when they did not change it, the text stays the one the room
    // has; the patch then leaves the text out (patchesOf), and a new colour still goes.
    const text = watch && (conflict || mine === original?.text) ? (watch.theirs() ?? mine) : mine;
    const final: NoteObject = { ...note, text };
    const index = this.replace(final);
    // An empty note stays: unlike an empty text, it can be seen.
    if (!original) this.ctx.record({ kind: "add", items: [{ object: final, index }] });
    else if (final.text !== original.text || final.color !== original.color || final.markdown !== original.markdown || final.font !== original.font) {
      this.ctx.record({ kind: "update", items: [{ before: original, after: final }] });
    } else {
      this.ctx.board.showShared(final.id);
    }
    this.ctx.sceneChanged();
    if (conflict) this.ctx.textConflict(conflict);
  }

  /** Puts the field over the note's inner area, with the font size the layout gives. */
  place(): void {
    const editing = this.editing;
    const note = this.current();
    if (!editing || !note) return;
    const { size, lines } = fitNote(editing.field.value, note.w, note.h, inFont(this.ctx.measure, note.font));
    const view = this.ctx.view();
    const blockHeight = lines.length * LINE_HEIGHT * size;
    const [sx, sy] = toScreen(view, note.x + NOTE_PADDING, note.y + (note.h - blockHeight) / 2);
    Object.assign(editing.field.element.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      width: `${(note.w - 2 * NOTE_PADDING) * view.zoom}px`,
      height: `${Math.ceil(blockHeight * view.zoom) + 1}px`,
      fontSize: `${size * view.zoom}px`,
      fontFamily: familyOf({ family: note.font }),
      color: noteTextColor(note),
      // The source of a Markdown note shows aligned left, as its formatted text does.
      textAlign: note.markdown ? "left" : "center",
    });
    editing.field.placed();
  }

  /** Opens the note at `p`, or a new one there. */
  open(p: Point): void {
    const original = this.openedAt(p);
    if (original) {
      this.write(original.id, original);
      return;
    }
    const half = NOTE_SIZE / 2;
    // Its corner goes onto the grid when that is on (layout spec).
    const box = { x: p.x - half, y: p.y - half, w: NOTE_SIZE, h: NOTE_SIZE };
    const by = snapBox(box, { ...this.ctx.snapTargets(new Set()), boxes: [] }, 0);
    const note: NoteObject = {
      id: newId(),
      type: "note",
      ...box,
      x: box.x + by.x,
      y: box.y + by.y,
      text: "",
      color: this.ctx.style().noteColor,
      font: this.ctx.style().font,
    };
    if (this.ctx.style().noteMarkdown) note.markdown = true;
    this.ctx.board.objects.push(note);
    this.write(note.id, null);
  }

  openObject(id: string): void {
    const note = this.current(id);
    if (note) this.write(id, note);
  }

  /** Opens the field over the note `id`, which was `original` before, or null for a new one. */
  private write(id: string, original: NoteObject | null): void {
    const field = new EditField(this.ctx.container, this, {
      label: "Note",
      wrap: true,
      markdownKeys: () => this.current(id)?.markdown === true,
    });
    this.editing = { field, id, original, watch: original ? new TextWatch(id, original.text, field, this.ctx) : null };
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
