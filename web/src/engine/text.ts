// Text layout: lines, the font, and the box a text takes up.
import type { TextObject } from "./types";

export const LINE_HEIGHT = 1.25;
export const FONT_FAMILY = "system-ui, sans-serif";

export function fontFor(size: number): string {
  return `${size}px ${FONT_FAMILY}`;
}

export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** Measures the width of one line of text at a font size, in the same units as the size. */
export type Measure = (line: string, size: number) => number;

export function textBox(t: TextObject, measure: Measure): { x: number; y: number; w: number; h: number } {
  const lines = splitLines(t.text);
  const w = Math.max(0, ...lines.map((line) => measure(line, t.size)));
  return { x: t.x, y: t.y, w, h: lines.length * LINE_HEIGHT * t.size };
}
