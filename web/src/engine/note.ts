// How a sticky note's text is laid out: wrapped to the note and as large as fits
// (sticky-notes spec, design of add-sticky-notes), with the layout shapes use too.
import { isDark } from "./color";
import { layoutCache } from "./layoutCache";
import { parseMarkdown } from "./markdown";
import { layoutRich, type PlacedText, type RichLayout } from "./richText";
import { inFont, LINE_HEIGHT, type Measure } from "./text";
import { layoutText, type TextLayout } from "./textLayout";
import type { NoteObject } from "./types";

export { wrapText } from "./textLayout";

export const NOTE_SIZE = 200;
/** Room between the note's edge and its text, in canvas units. */
export const NOTE_PADDING = 16;
export const NOTE_MAX_FONT = 32;
const NOTE_TEXT_COLOR = "#1e1e1e";

/** The colour of a note's text: white on a dark note (sticky-notes spec, "Text on a dark note"). */
export const noteTextColor = (note: Pick<NoteObject, "color">): string => (isDark(note.color) ? "#ffffff" : NOTE_TEXT_COLOR);

export type NoteLayout = TextLayout;

/** The largest font size up to NOTE_MAX_FONT at which the text fits inside the padding. */
export function fitNote(text: string, w: number, h: number, measure: Measure): NoteLayout {
  return layoutText(text, w - 2 * NOTE_PADDING, h - 2 * NOTE_PADDING, NOTE_MAX_FONT, "shrink", measure);
}

const cache = layoutCache<NoteObject, NoteLayout>();

/** fitNote for a note on the board, kept per object: a changed note is a new object. */
export function noteLayout(note: NoteObject, measure: Measure): NoteLayout {
  let layout = cache.get(note);
  if (!layout) {
    layout = fitNote(note.text, note.w, note.h, inFont(measure, note.font));
    cache.set(note, layout);
  }
  return layout;
}

const richCache = layoutCache<NoteObject, RichLayout>();

/** The formatted layout of a Markdown note (ADR-6HVXRQRS): as large as fits inside the padding,
 * up to NOTE_MAX_FONT for body text, kept per object like noteLayout. */
function noteRichLayout(note: NoteObject, measure: Measure): RichLayout {
  let layout = richCache.get(note);
  if (!layout) {
    layout = layoutRich(parseMarkdown(note.text), note.w - 2 * NOTE_PADDING, note.h - 2 * NOTE_PADDING, NOTE_MAX_FONT, "shrink", inFont(measure, note.font), "left", note.cutCode);
    richCache.set(note, layout);
  }
  return layout;
}

/** The formatted text of a Markdown note in its place, its lines centred in the note from top to
 * bottom, or null for a plain or empty note. */
export function noteFormatted(note: NoteObject, measure: Measure): PlacedText | null {
  if (!note.markdown || note.text === "") return null;
  const layout = noteRichLayout(note, measure);
  const { x, y, w, h } = note;
  return { layout, family: note.font, x: x + NOTE_PADDING, top: y + (h - layout.height) / 2, within: { x, y, w, h } };
}

/** Where a note's text starts: its lines are centred in the note. */
export function noteTextTop(note: NoteObject, size: number, lineCount: number): number {
  return note.y + (note.h - lineCount * LINE_HEIGHT * size) / 2;
}
