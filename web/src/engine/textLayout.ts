// How text is laid out in an area, for notes and for shapes: wrapped to the area's width, and
// shrunk until it fits, or kept at its size (sticky-notes and shape-text specs, design of
// add-shapes, "Text layout shared with notes").
import { LINE_HEIGHT, splitLines, type Measure } from "./text";
import type { TextFit } from "./types";

/** The floor of the search; text that does not fit even here is cut off when drawn. */
const MIN_FONT = 1;
const ROUNDS = 10;
/** Where a line can also break inside a word, as in a browser's field: after a hyphen or a sign like it,
 * unless another sign follows or it is the minus of a number, and before a dash. */
const IN_WORD = /(?<=[-–—…?])(?=[\p{L}([{])|(?<=.[-–—…?])(?=\p{N})|(?<=.)(?=—)/u;

/** The pieces of `word` between which a line can break with `inWords`: all of it without. */
export const breakable = (word: string, inWords: boolean): string[] => (inWords ? word.split(IN_WORD) : [word]);

export interface TextLayout {
  /** The font size the lines are drawn in. */
  size: number;
  lines: string[];
}

/** Wraps `text` to `width` at font size `size`: typed line breaks stay, lines break at spaces,
 * and a word longer than a line is broken between characters (like CSS pre-wrap with
 * overflow-wrap: anywhere). With `inWords` lines break after hyphens as well, as those of a text do
 * (ADR-6J0Y5C5V). With `hang` the spaces at which a line wraps are left out, as a browser's field lets them hang
 * over; those before a typed break stay. */
export function wrapText(text: string, width: number, size: number, measure: Measure, inWords = false, hang = false): string[] {
  const lines: string[] = [];
  for (const paragraph of splitLines(text)) {
    let line = "";
    let started = false;
    for (const [word, joint] of paragraph.split(" ").flatMap((w) => breakable(w, inWords).map((part, i) => [part, i ? "" : " "]))) {
      const candidate = started ? line + joint + word : word;
      if (!started || measure(candidate, size) <= width) {
        line = candidate;
        started = true;
        if (measure(line, size) <= width) continue;
      } else {
        lines.push(hang ? line.replace(/ +$/, "") : line);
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

/** The height `lineCount` lines take at `size`. */
export function blockHeight(lineCount: number, size: number): number {
  return lineCount * LINE_HEIGHT * size;
}

/**
 * The lines of `text` in an area `w` by `h`. `shrink` gives the largest size up to `size` at
 * which they fit; `grow` and `overflow` keep `size` and wrap to the width, however tall the
 * lines become. `hang` as for wrapText.
 */
export function layoutText(text: string, w: number, h: number, size: number, fit: TextFit, measure: Measure, hang = false): TextLayout {
  const width = Math.max(1, w);
  const layout = (s: number): TextLayout => ({ size: s, lines: wrapText(text, width, s, measure, false, hang) });
  const largest = layout(size);
  if (fit !== "shrink") return largest;
  const height = Math.max(1, h);
  const fits = (l: TextLayout) => blockHeight(l.lines.length, l.size) <= height;
  if (fits(largest)) return largest;
  // Wrapping changes with the size, so search: `low` always fits or is the floor.
  let low = layout(MIN_FONT);
  let high = size;
  for (let i = 0; i < ROUNDS; i++) {
    const middle = layout((low.size + high) / 2);
    if (fits(middle)) low = middle;
    else high = middle.size;
  }
  return low;
}
