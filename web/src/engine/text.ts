// Text layout: lines, the font, and the box a text takes up.
import type { TextObject } from "./types";

export const LINE_HEIGHT = 1.25;
export const FONT_FAMILY = "system-ui, sans-serif";
/** The font of inline code in notes. */
export const MONO_FAMILY = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** How a piece of text is set: bold, italic, in the font of code; each left out when off. */
export interface FontStyle {
  bold?: true;
  italic?: true;
  mono?: true;
}

/** The CSS font of text at `size` in `style`. */
export function fontFor(size: number, style: FontStyle = {}): string {
  return `${style.italic ? "italic " : ""}${style.bold ? "bold " : ""}${size}px ${style.mono ? MONO_FAMILY : FONT_FAMILY}`;
}

export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** Measures the width of one line of text at a font size, in the same units as the size, in the
 * board's plain font or in `style`. */
export type Measure = (line: string, size: number, style?: FontStyle) => number;

export function textBox(t: TextObject, measure: Measure): { x: number; y: number; w: number; h: number } {
  const lines = splitLines(t.text);
  const w = Math.max(0, ...lines.map((line) => measure(line, t.size)));
  return { x: t.x, y: t.y, w, h: lines.length * LINE_HEIGHT * t.size };
}
