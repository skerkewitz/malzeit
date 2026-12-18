// How a sticky note's text is laid out: wrapped to the note and as large as fits
// (sticky-notes spec, design of add-sticky-notes).
import { LINE_HEIGHT, splitLines, type Measure } from "./text";
import type { NoteObject } from "./types";

export const NOTE_SIZE = 200;
/** Room between the note's edge and its text, in canvas units. */
export const NOTE_PADDING = 16;
export const NOTE_MAX_FONT = 32;
/** The floor of the search; text that does not fit even here is cut off when drawn. */
const MIN_FONT = 1;
const ROUNDS = 10;

export interface NoteLayout {
  size: number;
  lines: string[];
}

/** Wraps `text` to `width` at font size `size`: typed line breaks stay, lines break at spaces,
 * and a word longer than a line is broken between characters (like CSS pre-wrap with
 * overflow-wrap: anywhere). */
export function wrapText(text: string, width: number, size: number, measure: Measure): string[] {
  const lines: string[] = [];
  for (const paragraph of splitLines(text)) {
    let line = "";
    let started = false;
    for (const word of paragraph.split(" ")) {
      const candidate = started ? `${line} ${word}` : word;
      if (!started || measure(candidate, size) <= width) {
        line = candidate;
        started = true;
        if (measure(line, size) <= width) continue;
      } else {
        lines.push(line);
        line = word;
      }
      // The line is a single word that is too long: break it between characters.
      while (measure(line, size) > width && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && measure(line.slice(0, cut), size) > width) cut--;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    lines.push(line);
  }
  return lines;
}

function fits(lines: string[], size: number, height: number): boolean {
  return lines.length * LINE_HEIGHT * size <= height;
}

/** The largest font size up to NOTE_MAX_FONT at which the text fits inside the padding. */
export function fitNote(text: string, w: number, h: number, measure: Measure): NoteLayout {
  const width = Math.max(1, w - 2 * NOTE_PADDING);
  const height = Math.max(1, h - 2 * NOTE_PADDING);
  const layout = (size: number): NoteLayout => ({ size, lines: wrapText(text, width, size, measure) });
  const largest = layout(NOTE_MAX_FONT);
  if (fits(largest.lines, largest.size, height)) return largest;
  // Wrapping changes with the size, so search: `low` always fits or is the floor.
  let low = layout(MIN_FONT);
  let high = NOTE_MAX_FONT;
  for (let i = 0; i < ROUNDS; i++) {
    const middle = layout((low.size + high) / 2);
    if (fits(middle.lines, middle.size, height)) low = middle;
    else high = middle.size;
  }
  return low;
}

const cache = new WeakMap<NoteObject, NoteLayout>();

/** fitNote for a note on the board, kept per object: a changed note is a new object. */
export function noteLayout(note: NoteObject, measure: Measure): NoteLayout {
  let layout = cache.get(note);
  if (!layout) {
    layout = fitNote(note.text, note.w, note.h, measure);
    cache.set(note, layout);
  }
  return layout;
}
