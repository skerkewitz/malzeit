// The colours and widths new objects are drawn with, and the fill, outline and kind of new
// shapes (drawing-style and shape-tools specs).
import { DEFAULT_TEXT_SIZE, FILL_PATTERN, isShapeKind, TEXT_SIZES } from "./shapes";
import type { BoardObject, OutlineStyle, ShapeKind, TextFit } from "./types";

export const COLORS = [
  { name: "Black", value: "#1e1e1e" },
  { name: "Red", value: "#e03131" },
  { name: "Blue", value: "#1971c2" },
  { name: "Green", value: "#2f9e44" },
  { name: "Orange", value: "#f08c00" },
  { name: "Grey", value: "#868e96" },
] as const;

export const WIDTHS = [
  { name: "Thin", value: 1.5, textSize: 16 },
  { name: "Medium", value: 3, textSize: 24 },
  { name: "Thick", value: 6, textSize: 36 },
] as const;

/** The colours of sticky notes (sticky-notes spec); light, so dark text stays readable. */
export const NOTE_COLORS = [
  { name: "Yellow", value: "#ffec99" },
  { name: "Orange", value: "#ffd8a8" },
  { name: "Pink", value: "#fcc2d7" },
  { name: "Purple", value: "#d0bfff" },
  { name: "Blue", value: "#a5d8ff" },
  { name: "Green", value: "#b2f2bb" },
] as const;

export interface Style {
  color: string;
  width: number;
  noteColor: string;
  /** The fill of new shapes, null for none. */
  fill: string | null;
  outline: OutlineStyle;
  /** The kind the shape tool draws. */
  shapeKind: ShapeKind;
}

export const DEFAULT_STYLE: Style = { color: COLORS[0].value, width: WIDTHS[1].value, noteColor: NOTE_COLORS[0].value, fill: null, outline: "solid", shapeKind: "rect" };

/** The font size of text written with `width` selected. */
export function textSizeFor(width: number): number {
  return (WIDTHS.find((w) => w.value === width) ?? WIDTHS[1]).textSize;
}

/** `object` in `color`: a note colour recolours notes, a line colour every other object but
 * diagrams and images, which keep their look; anything else is left as it is (drawing-style
 * spec, "Style applies to the selection"; images spec, "Style leaves images alone"). */
export function recoloured(object: BoardObject, color: string): BoardObject {
  if (NOTE_COLORS.some((c) => c.value === color)) return object.type === "note" ? { ...object, color } : object;
  if (!COLORS.some((c) => c.value === color)) return object;
  return object.type === "note" || object.type === "mermaid" || object.type === "image" ? object : { ...object, color };
}

/** `object` at `width`: lines and shapes take the width, a text the size that goes with it;
 * notes, diagrams and images are left as they are, and so is everything for another value. */
export function rewidened(object: BoardObject, width: number): BoardObject {
  if (!WIDTHS.some((w) => w.value === width)) return object;
  if (object.type === "note" || object.type === "mermaid" || object.type === "image") return object;
  if (object.type === "text") return { ...object, size: textSizeFor(width) };
  return { ...object, width };
}

/** A shape turned into `kind`, keeping its box, colours, outline and text; anything else is
 * left as it is (shape-tools spec, "Change a shape's kind"). */
export function reshaped(object: BoardObject, kind: ShapeKind): BoardObject {
  return object.type === "shape" && isShapeKind(kind) ? { ...object, shape: kind } : object;
}

/** A shape with the fill `fill`, or none for null; anything else is left as it is. */
export function refilled(object: BoardObject, fill: string | null): BoardObject {
  if (object.type !== "shape" || (fill !== null && !FILL_PATTERN.test(fill))) return object;
  const next = { ...object };
  if (fill === null) delete next.fill;
  else next.fill = fill.toLowerCase();
  return next;
}

/** A shape with the outline style `outline`; anything else is left as it is. */
export function reoutlined(object: BoardObject, outline: OutlineStyle): BoardObject {
  if (object.type !== "shape" || !["solid", "dashed", "dotted"].includes(outline)) return object;
  const next = { ...object };
  if (outline === "solid") delete next.outline;
  else next.outline = outline;
  return next;
}

/** A shape whose text has the size `size`, one of TEXT_SIZES; anything else is left as it is. */
export function retextSized(object: BoardObject, size: number): BoardObject {
  if (object.type !== "shape" || !TEXT_SIZES.some((s) => s.value === size)) return object;
  const next = { ...object };
  if (size === DEFAULT_TEXT_SIZE) delete next.textSize;
  else next.textSize = size;
  return next;
}

/** A shape whose text fits as `fit`; anything else is left as it is. */
export function refitted(object: BoardObject, fit: TextFit): BoardObject {
  if (object.type !== "shape" || !["shrink", "grow", "overflow"].includes(fit)) return object;
  const next = { ...object };
  if (fit === "shrink") delete next.fit;
  else next.fit = fit as "grow" | "overflow";
  return next;
}
