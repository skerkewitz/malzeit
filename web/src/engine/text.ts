// Text layout: lines and the font.
import type { TextFont } from "./types";

export const LINE_HEIGHT = 1.25;
/** The system's font: that of an object without a font of its own, as those from before format 18, and
 * of what is no object's text, such as the titles of frames. */
export const FONT_FAMILY = "system-ui, sans-serif";
/** The font of code beside it, inline and in blocks. */
const MONO_FAMILY = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** The fonts malzeit brings along, by the names they carry in the browser and in an SVG (fonts.ts). */
export const FAMILY_NAMES: Record<TextFont, string> = { sans: "Inter", serif: "Source Serif 4", mono: "JetBrains Mono", hand: "Shantell Sans" };

/** How a piece of text is set: in one of malzeit's fonts, bold, italic, as code; each left out when
 * off, and `family` for the system's font. */
export interface FontStyle {
  family?: TextFont | undefined;
  bold?: true;
  italic?: true;
  mono?: true;
}

/** The CSS families for `style`. A sign that a font does not have, such as a Greek letter in the
 * handwritten one, comes from the sans one, the same on every computer. Code in an object with a font is set
 * in malzeit's own mono, and without one in the system's. */
export function familyOf({ family, mono }: FontStyle): string {
  if (!family) return mono ? MONO_FAMILY : FONT_FAMILY;
  if (mono) family = "mono";
  return `${family === "sans" ? "" : `'${FAMILY_NAMES[family]}', `}${FAMILY_NAMES.sans}, ${FONT_FAMILY}`;
}

/** `measure` for text in the font `family`; the same for the system's. */
export function inFont(measure: Measure, family: TextFont | undefined): Measure {
  return family ? (line, size, style) => measure(line, size, { ...style, family }) : measure;
}

/** The CSS font of text at `size` in `style`. */
export function fontFor(size: number, style: FontStyle = {}): string {
  return `${style.italic ? "italic " : ""}${style.bold ? "bold " : ""}${size}px ${familyOf(style)}`;
}

export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** Measures the width of one line of text at a font size, in the same units as the size, in the
 * system's font or in `style`. */
export type Measure = (line: string, size: number, style?: FontStyle) => number;
