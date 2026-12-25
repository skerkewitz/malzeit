// Text layout: lines and the font.
import type { Lettered, TextFont, TextWeight } from "./types";

export const LINE_HEIGHT = 1.25;
/** The system's font: that of an object without a font of its own, as those from before format 18, and
 * of what is no object's text, such as the titles of frames. */
export const FONT_FAMILY = "system-ui, sans-serif";
/** The font of code beside it, inline and in blocks. */
const MONO_FAMILY = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** The fonts malzeit brings along, by the names they carry in the browser and in an SVG (fonts.ts). */
export const FAMILY_NAMES: Record<TextFont, string> = { sans: "Inter", serif: "Source Serif 4", mono: "JetBrains Mono", hand: "Shantell Sans" };

/** How all of an object's text is set: in one of malzeit's fonts, or the system's without `family`; in a weight
 * between regular and bold; and with room between its letters, in font sizes. Each is left out when off. */
export interface Face {
  family?: TextFont | undefined;
  weight?: TextWeight;
  spacing?: number;
}

/** How a piece of text is set: in the face of its object, bold, italic, as code. */
export interface FontStyle extends Face {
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

/** The letters of scripts that join them, such as Arabic, Syriac, N'Ko and Mongolian; as in
 * agent/malzeit-room/measure.py. */
const JOINED = /[\u0600-\u077f\u07c0-\u07ff\u0840-\u08ff\u1800-\u18af\ua840-\ua87f\ufb50-\ufdff\ufe70-\ufefc\u{10d00}-\u{10d3f}\u{1e900}-\u{1e95f}]/u;

/** Whether a canvas can put room between letters; Safari before 18.4 and Firefox before 115 cannot. */
const canSpace = typeof CanvasRenderingContext2D === "undefined" || "letterSpacing" in CanvasRenderingContext2D.prototype;

/** The face of `text` in an object that looks like `look`. A text with a joined script has no room between its letters:
 * not every browser leaves those joined on a canvas, and all that draws the text has to agree. Nor has any text
 * where the canvas cannot do it (ADR-6J451XDN). */
export function faceOf({ font, weight, letterSpacing }: Lettered & { font?: TextFont }, text: string): Face {
  const face: Face = { family: font };
  if (weight) face.weight = weight;
  if (letterSpacing && canSpace && !JOINED.test(text)) face.spacing = letterSpacing;
  return face;
}

/** A piece of text set in `style` in an object with the face `face`: code has no room between its letters. */
export function inFace(style: FontStyle | undefined, face: Face): FontStyle {
  // Most texts have a font alone, and a board measures and draws many words.
  if (!face.weight && !face.spacing) return { ...style, family: face.family };
  const font = { ...style, ...face };
  if (font.mono) delete font.spacing;
  return font;
}

/** `measure` for text with the face `face`; the same for the system's font alone. */
export function measureIn(measure: Measure, face: Face): Measure {
  if (!face.family && !face.weight && !face.spacing) return measure;
  const measured: Measure = (line, size, style) => measure(line, size, inFace(style, face));
  if (face.spacing) measured.spacing = face.spacing;
  return measured;
}

/** `measure` for text in the font `family`. */
export const inFont = (measure: Measure, family: TextFont | undefined): Measure => measureIn(measure, { family });

const WEIGHTS: Record<TextWeight, number> = { medium: 500, semibold: 600 };

/** The CSS weight of text in `style`: bold is always bold. */
export const weightOf = ({ bold, weight }: FontStyle): "bold" | "normal" | `${number}` => (bold ? "bold" : weight ? `${WEIGHTS[weight]}` : "normal");

/** The CSS font of text at `size` in `style`. */
export function fontFor(size: number, style: FontStyle = {}): string {
  return `${style.italic ? "italic " : ""}${style.bold || style.weight ? `${weightOf(style)} ` : ""}${size}px ${familyOf(style)}`;
}

export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** Measures the width of one line of text at a font size, in the same units as the size, in the
 * system's font or in `style`. There is room between its letters, and none after the last one. */
export interface Measure {
  (line: string, size: number, style?: FontStyle): number;
  /** The room it puts between letters other than those of code, in font sizes. */
  spacing?: number;
}
