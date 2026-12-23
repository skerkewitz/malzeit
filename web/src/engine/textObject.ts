// A text object's lines and the box it takes up (text-tool spec). They wrap at its width, and without
// one break only where typed (ADR-6J0Y5C5V). Headings are larger than its size by the factors of
// richText.ts (ADR-6HWXVPPZ).
import type { Box } from "./box";
import { layoutCache } from "./layoutCache";
import { formattedText } from "./markdown";
import { layoutRich, type PlacedText } from "./richText";
import { inFont, splitLines, type Measure } from "./text";
import { blockHeight, wrapText } from "./textLayout";
import type { TextObject } from "./types";

/** The widest a text can be made in the inspector. */
export const MAX_TEXT_WIDTH = 10000;

/** `w` as the width of a text of size `size`: room for a letter at least. */
export const textWidthOf = (w: number, size: number): number => Math.min(MAX_TEXT_WIDTH, Math.max(w, size));

const cache = layoutCache<TextObject, PlacedText | null>();

/** The formatted text of `t` in its place, or null when it shows as typed; kept per object, as a
 * changed text is a new object. */
export function textFormatted(t: TextObject, measure: Measure): PlacedText | null {
  if (!t.markdown) return null;
  let placed = cache.get(t);
  if (placed === undefined) {
    const rich = formattedText(t.text);
    placed = rich && { layout: layoutRich(rich, t.w ?? Infinity, Infinity, t.size, "overflow", inFont(measure, t.font), "left", t.cutCode, true), family: t.font, x: t.x, top: t.y };
    cache.set(t, placed);
  }
  return placed;
}

/** The lines of `text` as typed, wrapped as in a text object that looks like `look`. */
export function typedLines(text: string, { w, size, font }: Pick<TextObject, "w" | "size" | "font">, measure: Measure): string[] {
  return w === undefined ? splitLines(text) : wrapText(text, w, size, inFont(measure, font), true);
}

const lineCache = layoutCache<TextObject, string[]>();

/** The lines of a text that shows as typed, kept per object like textFormatted. */
export function textLines(t: TextObject, measure: Measure): string[] {
  let lines = lineCache.get(t);
  if (!lines) lineCache.set(t, (lines = typedLines(t.text, t, measure)));
  return lines;
}

/** The box of `t`: as wide as its width, or without one as its longest line. */
export function textBox(t: TextObject, measure: Measure): Box {
  const { x, y, size } = t;
  const formatted = textFormatted(t, measure);
  if (formatted) return { x, y, w: t.w ?? formatted.layout.width, h: formatted.layout.height };
  const lines = textLines(t, measure);
  return { x, y, w: t.w ?? Math.max(0, ...lines.map((line) => inFont(measure, t.font)(line, size))), h: blockHeight(lines.length, size) };
}

/** `t` at the width `w`, or without one for null. */
export function withTextWidth(t: TextObject, w: number | null): TextObject {
  if (w !== null) return { ...t, w: textWidthOf(w, t.size) };
  const next = { ...t };
  delete next.w;
  return next;
}
