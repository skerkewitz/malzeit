// A text object's formatted text and the box it takes up (text-tool spec). Its lines break only
// where typed, and headings are larger than its size by the factors of richText.ts (ADR-6HWXVPPZ).
import type { Box } from "./box";
import { formattedText } from "./markdown";
import { layoutRich, type PlacedText } from "./richText";
import { LINE_HEIGHT, splitLines, type Measure } from "./text";
import type { TextObject } from "./types";

const cache = new WeakMap<TextObject, PlacedText | null>();

/** The formatted text of `t` in its place, or null when it shows as typed; kept per object, as a
 * changed text is a new object. */
export function textFormatted(t: TextObject, measure: Measure): PlacedText | null {
  if (!t.markdown) return null;
  let placed = cache.get(t);
  if (placed === undefined) {
    const rich = formattedText(t.text);
    placed = rich && { layout: layoutRich(rich, Infinity, Infinity, t.size, "overflow", measure), x: t.x, top: t.y };
    cache.set(t, placed);
  }
  return placed;
}

export function textBox(t: TextObject, measure: Measure): Box {
  const formatted = textFormatted(t, measure);
  if (formatted) return { x: t.x, y: t.y, w: formatted.layout.width, h: formatted.layout.height };
  const lines = splitLines(t.text);
  const w = Math.max(0, ...lines.map((line) => measure(line, t.size)));
  return { x: t.x, y: t.y, w, h: lines.length * LINE_HEIGHT * t.size };
}
